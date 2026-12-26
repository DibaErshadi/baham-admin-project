import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { changedFiles } from '../../../../.claude/scripts/lib/changed-files.mjs';
import { checkImpact } from '../../../../.claude/scripts/lib/check-impact.mjs';

const temporary: string[] = [];
afterEach(() => {
	for (const directory of temporary.splice(0)) {
		if (!resolve(directory).startsWith(join(tmpdir(), 'ai-tools-'))) throw new Error('Unsafe fixture cleanup');
		rmSync(directory, { recursive: true, force: true });
	}
});

describe('impact selection', () => {
	it('does not invoke type generation for guidance, including structural AI changes', () => {
		expect(checkImpact(['AGENTS.md', '.agents/skills/new-feature/SKILL.md', '.claude/rules/stores.md'])).toMatchObject({
			types: false,
			contract: true,
			biome: [],
			tailwind: [],
		});
		expect(checkImpact(['README.md'])).toMatchObject({ types: false, contract: false });
	});
	it('combines code and guidance checks, including deleted TS and supported module extensions', () => {
		expect(
			checkImpact(
				['src/removed.ts', 'src/live.mts', '.claude/memory/state.md'],
				(file: string) => file !== 'src/removed.ts',
			),
		).toMatchObject({ types: true, contract: true, biome: ['src/live.mts'], tailwind: ['src/live.mts'] });
	});
	it('keeps tooling and test fixtures out of application Tailwind coverage', () => {
		expect(checkImpact(['.claude/scripts/new.mjs'])).toMatchObject({
			types: false,
			contract: true,
			biome: ['.claude/scripts/new.mjs'],
			tailwind: [],
		});
		expect(checkImpact(['src/tests/unit/probe.test.ts'])).toMatchObject({ types: true, tailwind: [] });
	});
	it('expands stylesheet coverage and remains conservative on configuration', () => {
		expect(checkImpact(['src/assets/styles/theme/media.css'])).toMatchObject({ types: false, fullTailwind: true });
		expect(checkImpact(['biome.jsonc'])).toMatchObject({ types: true, fullBiome: true });
		expect(checkImpact(['unknown.config'])).toMatchObject({ types: true });
	});
});

describe('Git change discovery', () => {
	const fixture = () => {
		const directory = mkdtempSync(join(tmpdir(), 'ai-tools-'));
		temporary.push(directory);
		const git = (...args: string[]) => execFileSync('git', args, { cwd: directory, encoding: 'utf8' }).trim();
		git('init', '--initial-branch=main');
		git('config', 'user.name', 'Fixture');
		git('config', 'user.email', 'fixture@example.invalid');
		mkdirSync(join(directory, 'src'));
		writeFileSync(join(directory, 'src', 'old name.ts'), 'export const value = 1;');
		git('add', '.');
		git('commit', '-qm', 'fixture');
		return { directory, git };
	};
	it('includes rename origins, new targets, staged edits and untracked Persian/spaced paths', () => {
		const { directory, git } = fixture();
		renameSync(join(directory, 'src/old name.ts'), join(directory, 'src/new name.ts'));
		git('add', '-A');
		writeFileSync(join(directory, 'src/نام تازه.ts'), 'export {};');
		expect(changedFiles(directory).all).toEqual(['src/new name.ts', 'src/old name.ts', 'src/نام تازه.ts']);
	});
	it('includes committed branch changes and treats a zero push base as all tracked files', () => {
		const { directory, git } = fixture();
		const base = git('rev-parse', 'HEAD');
		git('checkout', '-qb', 'feature');
		writeFileSync(join(directory, 'src/new.ts'), 'export {};');
		git('add', '.');
		git('commit', '-qm', 'feature');
		expect(changedFiles(directory, { base }).all).toEqual(['src/new.ts']);
		expect(changedFiles(directory, { branch: true }).all).toEqual(['src/new.ts']);
		expect(changedFiles(directory, { base: '00000000' }).all).toContain('src/old name.ts');
		expect(() => changedFiles(directory, { base: 'missing-ref' })).toThrow();
	}, 15_000);
	it('fails instead of reporting no changes outside a repository', () => {
		const directory = mkdtempSync(join(tmpdir(), 'ai-tools-'));
		temporary.push(directory);
		expect(() => changedFiles(directory)).toThrow(/git diff failed/);
	});
	it('scopes paths relative to a monorepo subfolder and falls back to master', () => {
		const directory = mkdtempSync(join(tmpdir(), 'ai-tools-'));
		temporary.push(directory);
		const appDir = join(directory, 'frontend');
		const git = (...args: string[]) => execFileSync('git', args, { cwd: directory, encoding: 'utf8' }).trim();
		git('init', '--initial-branch=master');
		git('config', 'user.name', 'Fixture');
		git('config', 'user.email', 'fixture@example.invalid');
		mkdirSync(join(appDir, 'src'), { recursive: true });
		writeFileSync(join(directory, 'CLAUDE.md'), 'backend');
		writeFileSync(join(appDir, 'CLAUDE.md'), '@AGENTS.md');
		writeFileSync(join(appDir, 'src', 'app.ts'), 'export const a = 1;');
		git('add', '.');
		git('commit', '-qm', 'base');
		git('checkout', '-qb', 'develop-frontend');
		writeFileSync(join(directory, 'pom.xml'), '<project/>');
		writeFileSync(join(appDir, 'src', 'feature.ts'), 'export const f = 1;');
		writeFileSync(join(appDir, 'CLAUDE.md'), '@AGENTS.md\n');
		git('add', '.');
		git('commit', '-qm', 'frontend change');
		writeFileSync(join(directory, 'other.txt'), 'outside');
		writeFileSync(join(appDir, 'src', 'local.ts'), 'export const l = 1;');
		expect(changedFiles(appDir, { branch: true })).toEqual({
			local: ['src/local.ts'],
			all: ['CLAUDE.md', 'src/feature.ts', 'src/local.ts'],
		});
		expect(changedFiles(appDir, { base: '00000000' }).all).not.toContain('pom.xml');
	}, 15_000);
});

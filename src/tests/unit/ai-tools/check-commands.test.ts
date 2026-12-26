import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const repository = process.cwd();
const temporary: string[] = [];
const fixture = () => {
	const root = mkdtempSync(join(tmpdir(), 'ai-commands-'));
	temporary.push(root);
	const write = (path: string, text: string) => {
		mkdirSync(dirname(join(root, path)), { recursive: true });
		writeFileSync(join(root, path), text);
	};
	const git = (...args: string[]) => {
		const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
		if (result.status !== 0) throw new Error(result.stderr);
	};
	git('init', '--initial-branch=main');
	git('config', 'user.name', 'Fixture');
	git('config', 'user.email', 'fixture@example.invalid');
	for (const path of [
		'check-changed.mjs',
		'validate-protected-paths.mjs',
		'lib/changed-files.mjs',
		'lib/check-impact.mjs',
	]) {
		const target = join(root, '.claude/scripts', path);
		mkdirSync(dirname(target), { recursive: true });
		copyFileSync(join(repository, '.claude/scripts', path), target);
	}
	write('.claude/scripts/validate-ai-contract.mjs', 'console.log("AI_FIXTURE");');
	write('.claude/scripts/check-architecture.mjs', 'console.log("ARCH_FIXTURE");');
	write('.claude/scripts/check-tailwind-canonical.mjs', 'console.log("TW_FIXTURE");');
	for (const path of ['next/dist/bin/next', 'typescript/bin/tsc', '@biomejs/biome/bin/biome']) {
		write(`node_modules/${path}`, 'console.log("CODE_FIXTURE");');
	}
	write('README.md', 'fixture');
	git('add', '.');
	git('commit', '-qm', 'fixture');
	const run = (script: string, args: string[] = []) =>
		spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: 'utf8', timeout: 5000 });
	return { root, write, run };
};
afterEach(() => {
	for (const root of temporary.splice(0)) {
		if (!resolve(root).startsWith(join(tmpdir(), 'ai-commands-'))) throw new Error('Unsafe fixture cleanup');
		rmSync(root, { recursive: true, force: true });
	}
});

describe('check command boundaries', () => {
	it('skips code tools for empty/text-only changes, but runs global types for code', () => {
		const { write, run } = fixture();
		const script = '.claude/scripts/check-changed.mjs';
		const empty = run(script);
		expect(empty.status).toBe(0);
		expect(empty.stdout).not.toContain('CODE_FIXTURE');
		write('.claude/rules/note.md', 'fixture');
		const text = run(script);
		expect(text.status).toBe(0);
		expect(text.stdout).toContain('AI_FIXTURE');
		expect(text.stdout).not.toContain('CODE_FIXTURE');
		write('src/tests/unit/probe.test.ts', 'export {};');
		const code = run(script);
		expect(code.status).toBe(0);
		expect(code.stdout).toContain('route types: ok');
		expect(code.stdout).toContain('typecheck: ok');
		expect(code.stdout).toContain('biome: ok');
		write('src/lib/probe.ts', 'export const probe = 1;\n');
		const arch = run(script);
		expect(arch.status).toBe(0);
		expect(arch.stdout).toContain('ARCH_FIXTURE');
		expect(arch.stdout).toContain('architecture: ok');
	}, 15_000);
	it('stops at the real protected-path guard before running code tools', () => {
		const { write, run } = fixture();
		write('src/nested/CLAUDE.md', 'fixture');
		const result = run('.claude/scripts/check-changed.mjs');
		expect(result.status).toBe(1);
		expect(result.stderr).toContain('Protected paths changed');
		expect(result.stdout).not.toContain('CODE_FIXTURE');
	});
	it('allows subfolder root CLAUDE.md and catches subfolder public/ inside a monorepo', () => {
		const root = mkdtempSync(join(tmpdir(), 'ai-commands-'));
		temporary.push(root);
		const appDir = join(root, 'frontend');
		const write = (path: string, text: string) => {
			mkdirSync(dirname(join(root, path)), { recursive: true });
			writeFileSync(join(root, path), text);
		};
		const git = (...args: string[]) => {
			const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
			if (result.status !== 0) throw new Error(result.stderr);
		};
		git('init', '--initial-branch=master');
		git('config', 'user.name', 'Fixture');
		git('config', 'user.email', 'fixture@example.invalid');
		for (const path of ['validate-protected-paths.mjs', 'lib/changed-files.mjs']) {
			const target = join(appDir, '.claude/scripts', path);
			mkdirSync(dirname(target), { recursive: true });
			copyFileSync(join(repository, '.claude/scripts', path), target);
		}
		write('CLAUDE.md', 'backend');
		write('backend/CLAUDE.md', 'backend module');
		write('frontend/CLAUDE.md', '@AGENTS.md');
		write('frontend/public/icon.png', 'png');
		git('add', '.');
		git('commit', '-qm', 'base');
		git('checkout', '-qb', 'develop-frontend');
		write('backend/CLAUDE.md', 'updated backend module');
		write('frontend/CLAUDE.md', '@AGENTS.md\n');
		git('add', '.');
		git('commit', '-qm', 'allow frontend root CLAUDE.md');
		const run = (args: string[] = []) =>
			spawnSync(process.execPath, ['.claude/scripts/validate-protected-paths.mjs', ...args], {
				cwd: appDir,
				encoding: 'utf8',
				timeout: 5000,
			});
		expect(run(['--branch']).status).toBe(0);
		write('frontend/public/icon.png', 'changed');
		const blocked = run();
		expect(blocked.status).toBe(1);
		expect(blocked.stderr).toContain('public/icon.png');
	}, 15_000);
	it('reports empty Tailwind scope explicitly and rejects unsupported/protected inputs', () => {
		const { write, run } = fixture();
		write('src/tests/unit/probe.test.ts', 'export {};');
		const script = join(repository, '.claude/scripts/check-tailwind-canonical.mjs');
		const empty = run(script, ['--changed']);
		expect(empty.status).toBe(0);
		expect(empty.stdout).toContain('no source files');
		for (const args of [['public/asset.tsx'], ['--unknown'], ['src/missing.tsx']]) {
			expect(run(script, args).status).toBe(2);
		}
	});
});

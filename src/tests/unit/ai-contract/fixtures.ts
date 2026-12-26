import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

export type ContractFixture = { temporary: string; root: string };

const script = (name: string) => resolve('.claude/scripts', name);

export const writeFixture = (fixture: ContractFixture, path: string, content: string) => {
	const target = resolve(fixture.root, path);
	const rel = relative(fixture.root, target);
	if (rel.startsWith('..') || isAbsolute(rel)) throw new Error('Fixture path leaves its root');
	mkdirSync(dirname(target), { recursive: true });
	writeFileSync(target, content);
};

export const createFixture = (): ContractFixture => {
	const temporary = mkdtempSync(join(tmpdir(), 'ai-contract-'));
	const fixture = { temporary, root: join(temporary, 'checkout with spaces') };
	const files: Record<string, string> = {
		'AGENTS.md': [
			'# Fixture contract',
			'- `src/components/**` → `.claude/rules/components.md`',
			'- `src/components/{page,organism}/**` → `.claude/rules/feature-composition.md`',
			'- `src/components/template/**` → `.claude/rules/routing.md`',
			'`.claude/architecture.md`',
			'<!-- BEGIN:nextjs-agent-rules -->',
			'Fixture managed block',
			'<!-- END:nextjs-agent-rules -->',
		].join('\n'),
		'CLAUDE.md': '@AGENTS.md\n',
		'src/components/AGENTS.md': ['components', 'feature-composition', 'routing']
			.map((name) => `Read \`.claude/rules/${name}.md\`.`)
			.join('\n'),
		'src/components/page/example/index.tsx': 'export {};\n',
		'src/components/organism/example/index.tsx': 'export {};\n',
		'src/components/template/example/index.tsx': 'export {};\n',
		'.github/workflows/check.yml': 'run: pnpm check\nrun: pnpm test:ai-tools\n# validate-protected-paths.mjs\n',
		'.claude/settings.json': '{}\n',
		'.agents/hooks.json': '{}\n',
		'.claude/architecture.md': '# Fixture system map\n',
		'.claude/memory/state.md': '# Fixture state\n',
		'.claude/memory/decisions.md': '# Fixture decisions\n',
		'.agents/skills/demo-flow/SKILL.md':
			'---\nname: demo-flow\ndescription: Fixture workflow.\n---\nRead [runner](scripts/runner.py).\n',
		'.agents/skills/demo-flow/scripts/runner.py': '# fixture resource\n',
		'.claude/skills/demo-flow/SKILL.md':
			'---\nname: demo-flow\ndescription: Fixture workflow.\n---\nRead `.agents/skills/demo-flow/SKILL.md`.\n',
		'package.json': JSON.stringify({
			scripts: Object.fromEntries(
				[
					'ai:inventory',
					'check',
					'check:arch',
					'check:changed',
					'check:tailwind',
					'test:ai-tools',
					'validate',
					'validate:ai',
					'validate:docs',
				].map((name) => [
					name,
					name === 'check' ? 'node fixture.mjs && pnpm check:arch && pnpm check:tailwind' : 'node fixture.mjs',
				]),
			),
		}),
	};
	for (const path of [
		'agy-guard.mjs',
		'check-architecture.mjs',
		'check-changed.mjs',
		'check-tailwind-canonical.mjs',
		'inventory.mjs',
		'rule-hint.mjs',
		'validate-protected-paths.mjs',
		'lib/glob.mjs',
		'lib/contract.mjs',
		'lib/changed-files.mjs',
		'lib/check-impact.mjs',
		'lib/class-sources.mjs',
		'lib/class-modules.mjs',
		'lib/tailwind-lsp.mjs',
	]) {
		files[`.claude/scripts/${path}`] = `// Fixture contract: ${path}\n`;
	}
	for (const [name, globs] of Object.entries({
		components: ['src/components/**'],
		'feature-composition': ['src/components/{page,organism}/**'],
		routing: ['src/components/template/**'],
	})) {
		files[`.claude/rules/${name}.md`] =
			`---\npaths:\n${globs.map((glob) => `  - '${glob}'`).join('\n')}\n---\n# Fixture ${name}\n`;
	}
	for (const [path, content] of Object.entries(files)) writeFixture(fixture, path, content);
	return fixture;
};

export const removeFixture = (fixture: ContractFixture) => {
	const rel = relative(tmpdir(), fixture.temporary);
	if (isAbsolute(rel) || !/^ai-contract-[^/\\]+$/.test(rel)) throw new Error('Unsafe fixture cleanup');
	rmSync(fixture.temporary, { recursive: true, force: true });
};

export const runContract = (fixture: ContractFixture) =>
	spawnSync(process.execPath, [script('validate-ai-contract.mjs')], {
		cwd: fixture.root,
		encoding: 'utf8',
		timeout: 10_000,
	});

export const runHint = (
	fixture: ContractFixture,
	input: unknown,
	cwd = fixture.root,
	launcher = script('rule-hint.mjs'),
) =>
	spawnSync(process.execPath, [launcher], {
		cwd,
		encoding: 'utf8',
		timeout: 10_000,
		input: typeof input === 'string' ? input : JSON.stringify(input),
		env: { ...process.env, TEMP: fixture.temporary, TMP: fixture.temporary, TMPDIR: fixture.temporary },
	});

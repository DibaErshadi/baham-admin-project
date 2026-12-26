import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { type ContractFixture, createFixture, removeFixture, runContract, writeFixture } from './fixtures';

describe('AI contract validator', () => {
	let fixture: ContractFixture;
	beforeEach(() => {
		fixture = createFixture();
	});
	afterEach(() => {
		removeFixture(fixture);
	});

	const append = (path: string, content: string) =>
		writeFixture(fixture, path, readFileSync(join(fixture.root, path), 'utf8') + content);
	const failure = (message: string) => {
		const result = runContract(fixture);
		expect(result.error).toBeUndefined();
		expect(result.status).toBe(1);
		expect(result.stderr).toContain(message);
	};

	it('accepts a tri-tool contract with canonical .agents/skills, thin Claude loaders and hooks', () => {
		const result = runContract(fixture);
		expect(result.error).toBeUndefined();
		expect(result.status, result.stderr).toBe(0);
		expect(result.stdout).toContain('AI contract valid');
	});

	it('requires full Tailwind and architecture gates in package.json check', () => {
		const path = 'package.json';
		writeFixture(
			fixture,
			path,
			readFileSync(join(fixture.root, path), 'utf8').replace(
				'&& pnpm check:tailwind',
				'&& pnpm check:tailwind --changed',
			),
		);
		failure('check must run full `pnpm check:tailwind`');
	});

	it('rejects manual references/, legacy commands/, .codex/ and GEMINI.md', () => {
		writeFixture(fixture, '.claude/references/manual.md', '# stale\n');
		failure('.claude/references/ is forbidden');
		writeFixture(fixture, 'GEMINI.md', '# dup\n');
		failure('GEMINI.md is forbidden');
	});

	it('resolves Markdown links relative to their owning document', () => {
		append('.claude/rules/components.md', '\n[Map](../architecture.md)\n');
		expect(runContract(fixture).status).toBe(0);
		append('.claude/rules/components.md', '\n[Missing](../missing.md)\n');
		failure("links '../missing.md', which does not exist");
	});

	it('resolves angle-wrapped Markdown paths with spaces in canonical skills', () => {
		writeFixture(fixture, '.agents/skills/demo-flow/examples/with spaces.md', '# Fixture example\n');
		append('.agents/skills/demo-flow/SKILL.md', '\n[Example](<examples/with spaces.md>)\n');
		expect(runContract(fixture).status).toBe(0);
	});

	it.each(['[Missing](references/missing.md)', '`scripts/missing.py`', '`./examples/missing.md`'])(
		'rejects a missing canonical skill resource: %s',
		(reference) => {
			append('.agents/skills/demo-flow/SKILL.md', `\n${reference}\n`);
			failure('which does not exist');
		},
	);

	it('checks brace-expanded paths and filename wildcards', () => {
		append('.claude/rules/components.md', '\n`.claude/memory/{state,missing}.md`\n');
		failure("links '.claude/memory/{state,missing}.md', which does not exist");
	});

	it('does not treat code examples or protected public paths as doc links', () => {
		append(
			'.claude/rules/components.md',
			'\nImport `../../adapters/endpoint`.\n```ts\nimport x from "./not-a-doc";\n```\n[Artifact](../../public/absent.svg)\n',
		);
		expect(runContract(fixture).status).toBe(0);
	});

	it('rejects a local link outside the repository', () => {
		append('.claude/rules/components.md', '\n[Escape](../../../outside.md)\n');
		failure('leaves the repository');
	});

	it('rejects mismatched Claude loader metadata or copied resources in loader', () => {
		const path = '.claude/skills/demo-flow/SKILL.md';
		writeFixture(
			fixture,
			path,
			readFileSync(join(fixture.root, path), 'utf8').replace('Fixture workflow.', 'Different workflow.'),
		);
		failure('Claude loader name/description must match canonical metadata');
	});

	it('rejects copied resources inside a Claude skill loader', () => {
		writeFixture(fixture, '.claude/skills/demo-flow/scripts/runner.py', '# copied resource\n');
		failure('Claude loader must contain only SKILL.md');
	});

	it('checks root routing domains against rule paths frontmatter', () => {
		const path = 'AGENTS.md';
		writeFixture(
			fixture,
			path,
			readFileSync(join(fixture.root, path), 'utf8').replace('`src/components/**`', '`src/components/atom/**`'),
		);
		failure("does not route 'src/components/**'");
	});

	it('enforces worst-case per-task matched rules context budget', () => {
		append('.claude/rules/components.md', `\n${'a'.repeat(5_600)}\n`);
		append('.claude/rules/feature-composition.md', `\n${'b'.repeat(5_600)}\n`);
		failure('matched rules total');
	});

	it('rejects invalid .agents/hooks.json', () => {
		writeFixture(fixture, '.agents/hooks.json', '{invalid');
		failure('.agents/hooks.json: invalid JSON');
	});
});

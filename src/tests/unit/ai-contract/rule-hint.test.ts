import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { type ContractFixture, createFixture, removeFixture, runHint, writeFixture } from './fixtures';

describe('AI rule reminder', () => {
	let fixture: ContractFixture;
	beforeEach(() => {
		fixture = createFixture();
	});
	afterEach(() => {
		removeFixture(fixture);
	});
	const target = 'src/components/page/example/index.tsx';
	const expectAllRules = (output: string) => {
		const parsed: unknown = JSON.parse(output);
		expect(parsed).toMatchObject({ hookSpecificOutput: { hookEventName: 'PreToolUse' } });
		for (const name of ['components', 'feature-composition']) {
			expect(output).toContain(`.claude/rules/${name}.md`);
		}
		expect(output).not.toContain('.claude/rules/routing.md');
		expect(output).toContain(target);
	};

	it.each(['relative', 'absolute'])('finds all overlapping rules for a %s path', (kind) => {
		const filePath = kind === 'absolute' ? join(fixture.root, target) : target;
		const result = runHint(fixture, { cwd: fixture.root, tool_input: { file_path: filePath } });
		expect(result.error).toBeUndefined();
		expect(result.status, result.stderr).toBe(0);
		expectAllRules(result.stdout);
	});

	it('resolves a relative target from the hook cwd inside a subfolder', () => {
		const cwd = join(fixture.root, 'src/components/page');
		const result = runHint(fixture, { cwd, tool_input: { file_path: 'example/index.tsx' } }, cwd);
		expectAllRules(result.stdout);
	});

	it('launches Node with a separate script argument containing spaces', () => {
		for (const path of ['rule-hint.mjs', 'lib/contract.mjs', 'lib/glob.mjs']) {
			writeFixture(fixture, `.claude/scripts/${path}`, readFileSync(join('.claude/scripts', path), 'utf8'));
		}
		const cwd = join(fixture.root, 'src/components/page/example');
		const result = runHint(
			fixture,
			{ cwd, tool_input: { file_path: 'index.tsx' } },
			cwd,
			join(fixture.root, '.claude/scripts/rule-hint.mjs'),
		);
		expect(result.status, result.stderr).toBe(0);
		expectAllRules(result.stdout);
	});

	it('uses the current worktree contract, regardless of the launcher location', () => {
		writeFixture(fixture, '.git', 'gitdir: ../original/.git/worktrees/test\n');
		const cwd = join(fixture.root, 'src/components/page/example');
		const result = runHint(fixture, { cwd, tool_input: { file_path: './index.tsx' } }, fixture.temporary);
		expectAllRules(result.stdout);
	});

	it('defaults to the process cwd when input has no cwd', () => {
		const cwd = join(fixture.root, 'src/components/page/example');
		expectAllRules(runHint(fixture, { tool_input: { file_path: 'index.tsx' } }, cwd).stdout);
	});

	it('emits once per rule and session, without suppressing another checkout', () => {
		const input = { session_id: 'fixture-session', cwd: fixture.root, tool_input: { file_path: target } };
		expectAllRules(runHint(fixture, input).stdout);
		expect(runHint(fixture, input).stdout).toBe('');
		const second = createFixture();
		try {
			// Share the hint cache to model two checkouts in one client session.
			expectAllRules(runHint(fixture, { ...input, cwd: second.root }).stdout);
		} finally {
			removeFixture(second);
		}
	});

	it('does not persist a shared cache when the session id is missing', () => {
		const input = { cwd: fixture.root, tool_input: { file_path: target } };
		expectAllRules(runHint(fixture, input).stdout);
		expectAllRules(runHint(fixture, input).stdout);
	});

	it('reminds only for shell writes, not reads', () => {
		expect(runHint(fixture, { tool_input: { command: `rg title ${target}` } }).stdout).toBe('');
		expectAllRules(runHint(fixture, { tool_input: { command: `Set-Content ${target} value` } }).stdout);
	});

	it('ignores a target outside the root', () => {
		expect(runHint(fixture, { tool_input: { file_path: '../outside.tsx' } }).stdout).toBe('');
	});

	it('fails silently for malformed input or a directory without a contract', () => {
		const malformed = runHint(fixture, '{invalid');
		expect(malformed.status).toBe(0);
		expect(malformed.stdout).toBe('');
		const cwd = join(fixture.temporary, 'without contract');
		mkdirSync(cwd);
		expect(runHint(fixture, { cwd, tool_input: { file_path: target } }, cwd).stdout).toBe('');
	});
});

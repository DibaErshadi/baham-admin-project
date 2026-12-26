import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import {
	canonicalDiagnostics,
	cssClassSources,
	sourcePosition,
} from '../../../../.claude/scripts/lib/tailwind-lsp.mjs';

const root = process.cwd();
const temporary: string[] = [];
afterEach(() => {
	for (const directory of temporary.splice(0)) {
		if (!resolve(directory).startsWith(join(tmpdir(), 'ai-lsp-'))) throw new Error('Unsafe fixture cleanup');
		rmSync(directory, { recursive: true, force: true });
	}
});
const candidate = (text: string, line = 1) => ({
	file: join(root, 'src/probe.tsx'),
	text,
	raw: `'${text}'`,
	line,
	column: 4,
});

describe('official canonical diagnostics', () => {
	it('uses the actual theme and returns mapped official suggestions, preserving valid arbitrary CSS', async () => {
		const directory = mkdtempSync(join(tmpdir(), 'ai-lsp-'));
		temporary.push(directory);
		const cssFile = join(directory, 'probe.css');
		writeFileSync(cssFile, '.x { @apply p-[4px]; }');
		const findings = await canonicalDiagnostics({
			root,
			cssFiles: [cssFile],
			candidates: [
				candidate('w-[4px] gap-[8px]', 3),
				candidate('w-1 grid-cols-[1fr_2fr] bg-surface-primary', 4),
				candidate('[@media_print]:[display:flex]', 5),
			],
		});
		expect(findings).toEqual(
			expect.arrayContaining([
				expect.objectContaining({
					line: 3,
					column: 5,
					code: 'suggestCanonicalClasses',
					message: expect.stringContaining('w-1'),
				}),
				expect.objectContaining({ line: 3, message: expect.stringContaining('gap-2') }),
				expect.objectContaining({ line: 5, message: expect.stringContaining('print:flex') }),
			]),
		);
		expect(findings.some((finding) => finding.line === 4)).toBe(false);
		expect(findings).toContainEqual(
			expect.objectContaining({ file: cssFile, line: 1, column: 13, message: expect.stringContaining('p-1') }),
		);
	}, 40_000);
	it('maps an escaped string position to the original line', () => {
		const source = { ...candidate('p-1\nw-[4px]', 7), raw: "'p-1\\nw-[4px]'" };
		expect(sourcePosition(source, '<div className={"p-1\\n'.length)).toMatchObject({ line: 7, column: 10 });
	});
	it('extracts only CSS @apply classes with original positions, rejecting unparseable input', () => {
		const file = join(root, 'src/style.css');
		expect(cssClassSources(file, '.x { content: "w-[8px]"; }\n.y { @apply w-[4px] gap-[8px] !important; }')).toEqual([
			expect.objectContaining({ text: 'w-[4px] gap-[8px]', raw: 'w-[4px] gap-[8px] !important', line: 2, column: 13 }),
		]);
		expect(() => cssClassSources(file, '.x {')).toThrow();
	});
	it('fails for missing binary and entrypoint', async () => {
		await expect(canonicalDiagnostics({ root, serverPath: join(root, 'missing-lsp') })).rejects.toThrow(/missing/);
		await expect(canonicalDiagnostics({ root: tmpdir(), serverPath: process.execPath })).rejects.toThrow(
			/entrypoint missing/,
		);
	});
	it('bounds a silent server and detects child failure', async () => {
		const directory = mkdtempSync(join(tmpdir(), 'ai-lsp-'));
		temporary.push(directory);
		const serverPath = join(directory, 'fake.mjs');
		writeFileSync(serverPath, 'process.stdin.resume();');
		await expect(canonicalDiagnostics({ root, serverPath, timeoutMs: 250 })).rejects.toThrow(/timed out/);
		writeFileSync(serverPath, 'process.exit(9);');
		await expect(canonicalDiagnostics({ root, serverPath, timeoutMs: 2000 })).rejects.toThrow(/exited 9/);
	});
	it.each(['empty', 'wrong-theme'])('rejects an initialized server with %s evidence', async (mode) => {
		const directory = mkdtempSync(join(tmpdir(), 'ai-lsp-'));
		temporary.push(directory);
		const serverPath = join(directory, 'fake.mjs');
		writeFileSync(
			serverPath,
			`
let buffer = Buffer.alloc(0);
const send = (message) => { const body = Buffer.from(JSON.stringify({jsonrpc: '2.0', ...message})); process.stdout.write('Content-Length: ' + body.length + '\\r\\n\\r\\n'); process.stdout.write(body); };
process.stdin.on('data', (chunk) => {
 buffer = Buffer.concat([buffer, chunk]);
 while (true) {
  const end = buffer.indexOf('\\r\\n\\r\\n'); if (end < 0) break;
  const length = Number(buffer.subarray(0, end).toString().match(/Content-Length: (\\d+)/)[1]);
  if (buffer.length < end + 4 + length) break;
  const message = JSON.parse(buffer.subarray(end + 4, end + 4 + length)); buffer = buffer.subarray(end + 4 + length);
  if (message.method === 'initialize') send({id: message.id, result: {capabilities: {}}});
  if (message.method === 'textDocument/hover') send({id: message.id, result: null});
  if (message.method === 'textDocument/didOpen') send({method: 'textDocument/publishDiagnostics', params: {uri: message.params.textDocument.uri, diagnostics: ${mode === 'empty' ? '[]' : "[{code:'suggestCanonicalClasses', range:{start:{line:0,character:0}}}]"}}});
 }
});`,
		);
		await expect(canonicalDiagnostics({ root, serverPath, timeoutMs: 1500 })).rejects.toThrow(
			mode === 'empty' ? /project control diagnostic/ : /theme was not loaded/,
		);
	});
});

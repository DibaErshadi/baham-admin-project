import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { checkFile } from '../../../../.claude/scripts/check-architecture.mjs';

const agyGuard = resolve('.claude/scripts/agy-guard.mjs');

const runGuard = (payload: unknown) =>
	spawnSync(process.execPath, [agyGuard], {
		cwd: process.cwd(),
		encoding: 'utf8',
		input: JSON.stringify(payload),
		timeout: 5_000,
	});

describe('check-architecture AST gate', () => {
	it('blocks raw network calls, barrel self-imports and layer boundary violations', () => {
		const rawNet = checkFile(
			'src/components/page/orders/index.tsx',
			"export const Orders = () => { void fetch('/api/x'); return null; };\n",
		);
		expect(rawNet.some((f) => f.rule === 'no-raw-network')).toBe(true);

		const atomBarrel = checkFile(
			'src/components/atom/demo/demo.tsx',
			"import { useOverlay } from '@/hooks';\nimport { adapters } from '@/services';\nexport const Demo = () => (useOverlay, adapters, null);\n",
		);
		expect(atomBarrel.filter((f) => f.rule === 'layer-boundaries').length).toBe(2);

		const serviceSelf = checkFile(
			'src/services/api/orders/endpoints.ts',
			"import { adapters } from '@/services';\nexport const x = adapters;\n",
		);
		expect(serviceSelf.some((f) => f.rule === 'no-barrel-self-import')).toBe(true);

		const storeScopeBarrel = checkFile(
			'src/components/page/orders/index.tsx',
			"import { page_example } from '@/zustand/page';\nexport const Orders = () => (page_example, null);\n",
		);
		expect(storeScopeBarrel.some((f) => f.rule === 'no-barrel-self-import')).toBe(true);
	});

	it('blocks default exports, handle* names, raw palette colors, template className and explicit any outside DTOs', () => {
		const badComponent = checkFile(
			'src/components/atom/demo/demo.tsx',
			[
				'export default function Demo(x: any) {',
				'  const handleClick = () => x;',
				`  return <div onClick={handleClick} className={\`bg-red-500 \${x}\`} />;`,
				'}',
			].join('\n'),
		);
		const rules = new Set(badComponent.map((f) => f.rule));
		expect(rules.has('component-contract')).toBe(true);
		expect(rules.has('styling-contract')).toBe(true);
		expect(rules.has('no-explicit-any')).toBe(true);

		const dtoAllowed = checkFile(
			'src/services/api/orders/type.ts',
			'export namespace Type { export interface GetDTO { [key: string]: any; id: number; } }\n',
		);
		expect(dtoAllowed).toEqual([]);
	});

	it('enforces thin page.tsx routes, paths.ts usage and non-JSON store initState', () => {
		const fatRoute = checkFile(
			'src/app/(dashboard)/orders/page.tsx',
			"'use client';\nimport { useApiQuery } from '@/hooks';\nexport default function Page() { return useApiQuery ? null : null; }\n",
		);
		expect(fatRoute.some((f) => f.rule === 'thin-routes')).toBe(true);

		const literalRoute = checkFile(
			'src/components/page/orders/index.tsx',
			"export const Orders = () => <a href='/orders'>x</a>;\n",
		);
		expect(literalRoute.some((f) => f.rule === 'no-literal-routes')).toBe(true);

		const badStore = checkFile(
			'src/zustand/page/orders/index.ts',
			'export const initState = { createdAt: new Date() };\n',
		);
		expect(badStore.some((f) => f.rule === 'store-contract')).toBe(true);
	});

	it('blocks CORE importing SAMPLE while allowing CORE auth seam', () => {
		const coreSample = checkFile(
			'src/hooks/use-demo/use-demo.ts',
			"import * as page_example from '@/zustand/page/example';\nexport const useDemo = () => page_example;\n",
		);
		expect(coreSample.some((f) => f.rule === 'layer-boundaries')).toBe(true);

		const coreAuth = checkFile(
			'src/app/api/_lib/demo.ts',
			"import { AUTH_PATH } from '@/services/api/auth/paths';\nexport const p = AUTH_PATH;\n",
		);
		expect(coreAuth).toEqual([]);
	});
});

describe('Antigravity PreToolUse protected-path guard', () => {
	it('denies edits to public/, .codex/, GEMINI.md and nested CLAUDE.md', () => {
		for (const target of ['public/favicon.ico', '.codex/config.toml', 'GEMINI.md', 'src/CLAUDE.md']) {
			const res = runGuard({
				cwd: process.cwd(),
				toolCall: { name: 'edit_file', args: { Path: resolve(process.cwd(), target) } },
			});
			expect(res.status).toBe(0);
			expect(JSON.parse(res.stdout)).toMatchObject({ decision: 'deny' });
		}
	});

	it('allows normal source and root CLAUDE.md edits', () => {
		for (const target of ['src/lib/utils.ts', 'CLAUDE.md']) {
			const res = runGuard({
				cwd: process.cwd(),
				toolCall: { name: 'edit_file', args: { Path: resolve(process.cwd(), target) } },
			});
			expect(res.status).toBe(0);
			expect(JSON.parse(res.stdout)).toMatchObject({ decision: 'allow' });
		}
	});
});

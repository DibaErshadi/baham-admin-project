import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { extractClassSources } from '../../../../.claude/scripts/lib/class-sources.mjs';

const temporary: string[] = [];
afterEach(() => {
	for (const directory of temporary.splice(0)) {
		if (!resolve(directory).startsWith(join(tmpdir(), 'ai-classes-'))) throw new Error('Unsafe fixture cleanup');
		rmSync(directory, { recursive: true, force: true });
	}
});
const fixture = (code: string, extra: Record<string, string> = {}) => {
	const root = mkdtempSync(join(tmpdir(), 'ai-classes-'));
	temporary.push(root);
	mkdirSync(join(root, 'src'));
	writeFileSync(join(root, 'src/probe.tsx'), code);
	for (const [file, content] of Object.entries(extra)) writeFileSync(join(root, 'src', file), content);
	return extractClassSources(root, ['src/probe.tsx']);
};

describe('authored class extraction', () => {
	it('resolves JSX, props, cn, branches, arrays and consumed maps without business strings', () => {
		const result = fixture(`
const unused = { small: 'w-[900px]' };
const message = 'w-[800px]';
const sizes = { small: { shell: 'p-[4px]', label: 'business' }, large: { shell: 'p-[8px]', label: 'business' } };
const props = { boxProps: { className: 'h-[16px]' } };
export const Item = ({ size, active, boxProps }) => {
 const dims = sizes[size];
 return <div {...props.boxProps} className={cn('gap-[8px]', active && 'mt-[4px]', active ? 'mb-[4px]' : 'mb-[8px]', [dims.shell], { 'w-[4px]': active }, boxProps?.className)} />;
};`);
		expect(result.gaps).toEqual([]);
		expect(result.candidates.map((item) => item.text).sort()).toEqual(
			['gap-[8px]', 'h-[16px]', 'mb-[4px]', 'mb-[8px]', 'mt-[4px]', 'p-[4px]', 'p-[8px]', 'w-[4px]'].sort(),
		);
		expect(result.inputs).toHaveLength(1);
	});
	it('resolves local constants and imported maps, preserving original location', () => {
		const result = fixture("import { sizes } from './classes';\nconst el = <div className={sizes.small} />;", {
			'classes.ts': "export const sizes = { small: 'p-[4px]' };",
		});
		expect(result.gaps).toEqual([]);
		expect(result.candidates[0]).toMatchObject({ text: 'p-[4px]', line: 1, column: 31 });
		expect(result.candidates[0]?.file).toMatch(/classes\.ts$/);
	});
	it('uses lexical scope and preserves defaults while reporting forwarded inputs', () => {
		const result = fixture(`const style = 'p-[4px]';
export const Outer = ({ className = 'h-[16px]' }) => {
 const style = 'p-[8px]';
 return <div className={cn(style, className)} />;
};`);
		expect(result.gaps).toEqual([]);
		expect(result.candidates.map((item) => item.text).sort()).toEqual(['h-[16px]', 'p-[8px]']);
		expect(result.inputs).toHaveLength(1);
	});
	it.each([
		// biome-ignore lint/suspicious/noTemplateCurlyInString: source fixture must retain the expression.
		'const el = <div className={`w-${size}`} />;',
		'const el = <div className={makeClass()} />;',
		"import { style } from 'missing-package'; const el = <div className={style} />;",
		"let style = 'p-1'; style = getStyle(); const el = <div className={style} />;",
		'const a = b; const b = a; const el = <div className={a} />;',
	])('reports unresolved production rather than false clean: %s', (source) => {
		expect(fixture(source).gaps.length).toBeGreaterThan(0);
	});
	it('rejects syntax errors', () => {
		expect(() => fixture('const = <div />')).toThrow();
	});
	it('tracks custom class props through local component contracts, barrels and wrappers', () => {
		const result = fixture(
			"import { Wrapper } from './index'; const el = <Wrapper width='min-w-[640px]' title='w-[900px]' />;",
			{
				'index.ts': "export * from './wrapper';",
				'wrapper.tsx':
					"import { Table } from './table'; export const Wrapper = ({width, title}) => <Table width={width} title={title} />;",
				'table.tsx': 'export const Table = ({width, title}) => <div className={cn(width)}>{title}</div>;',
			},
		);
		expect(result.gaps).toEqual([]);
		expect(result.candidates.map((item) => item.text)).toEqual(['min-w-[640px]']);
	});
	it('terminates cyclic re-exports with a coverage gap', () => {
		const result = fixture("import { style } from './a'; const el = <div className={style} />;", {
			'a.ts': "export { style } from './b';",
			'b.ts': "export { style } from './a';",
		});
		expect(result.gaps[0]?.reason).toMatch(/Cyclic/);
	});
	it('follows imported intrinsic JSX props without treating labels as classes', () => {
		const result = fixture("import { props } from './props'; const el = <div {...props} />;", {
			'props.ts': "export const props = { className: 'h-[16px]', title: 'w-[900px]' };",
		});
		expect(result.gaps).toEqual([]);
		expect(result.candidates.map((item) => item.text)).toEqual(['h-[16px]']);
	});
	it('resolves spread props, computed class keys and helper return values without running code', () => {
		const result = fixture(`
const makeProps = (className) => ({ className, title: 'w-[900px]' });
const base = { className: 'h-[16px]' };
const chosen = active ? 'p-[4px]' : 'p-[8px]';
export const Item = ({boxProps}) => <div {...base} {...makeProps('gap-[8px]')} className={cn({[chosen]: active}, boxProps?.className)} />;`);
		expect(result.gaps).toEqual([]);
		expect(result.candidates.map((item) => item.text).sort()).toEqual(['gap-[8px]', 'h-[16px]', 'p-[4px]', 'p-[8px]']);
	});
	it('follows callback class props through a consumer without scanning business callback values', () => {
		const result = fixture(`
const Rows = ({ rowProps }) => { const extra = rowProps?.(record); return <div {...extra} />; };
const el = <Rows rowProps={() => ({ className: 'w-[4px]', title: 'w-[900px]' })} />;`);
		expect(result.gaps).toEqual([]);
		expect(result.candidates.map((item) => item.text)).toEqual(['w-[4px]']);
		expect(result.inputs.some((item) => item.path.includes('()'))).toBe(true);
	});
	it('resolves imported helper arguments and all consumed map alternatives', () => {
		const result = fixture("import { props } from './props'; const el = <div {...props('p-[4px]')} />;", {
			'props.ts': 'export const props = (className) => ({ className });',
		});
		expect(result.gaps).toEqual([]);
		expect(result.candidates.map((item) => item.text)).toEqual(['p-[4px]']);
		const mapped = fixture(`
const defaults = {base: 1};
const classes = {base: {1: 'p-[4px]'}, lg: {2: 'p-[8px]'}};
const resolve = (options) => Object.keys({...defaults, ...options}).map((key) => classes[key]?.[options[key]]).filter(Boolean).join(' ');
export const Item = ({options}) => <div className={resolve(options)} />;`);
		expect(mapped.gaps).toEqual([]);
		expect(mapped.candidates.map((item) => item.text).sort()).toEqual(['p-[4px]', 'p-[8px]']);
	});
	it('separates generated next/font classes from authored utilities and preserves unknown generators', () => {
		const result = fixture(
			"import font from 'next/font/local'; const face = font({src: './font.woff'}); const el = <div className={cn(face.variable, face.className, 'w-[4px]')} />;",
		);
		expect(result.gaps).toEqual([]);
		expect(result.inputs).toHaveLength(2);
		expect(result.candidates.map((item) => item.text)).toEqual(['w-[4px]']);
	});
	it.each([
		'const props = {...makeProps()}; const el = <div {...props} />;',
		'const classes = {[makeKey()]: true}; const el = <div className={cn(classes)} />;',
		'const loop = () => loop(); const el = <div className={loop()} />;',
		'const keys = Object.keys({...makeProps()}); const el = <div className={keys.map((key) => key).join(" ")} />;',
		"import font from 'unknown-font'; const face = font(); const el = <div className={face.className} />;",
	])('keeps unknown generation and recursion as coverage failures: %s', (source) => {
		expect(fixture(source).gaps.length).toBeGreaterThan(0);
	});
});

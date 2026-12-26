import { describe, expect, it, vi } from 'vitest';

import { ObjectAPI } from '@/helper/object-api/object-api';

describe('ObjectAPI.forEach / map', () => {
	it('visits every entry with key, value and index', () => {
		const seen: [string, unknown, number][] = [];
		ObjectAPI.forEach({ a: 1, b: 2 }, (key, value, index) => seen.push([key, value, index]));

		expect(seen).toEqual([
			['a', 1, 0],
			['b', 2, 1],
		]);
	});

	it('keeps the deprecated map alias behaving like forEach', () => {
		const spy = vi.fn();
		ObjectAPI.map({ a: 1 }, spy);
		expect(spy).toHaveBeenCalledWith('a', 1, 0);
	});

	it('tolerates an empty object', () => {
		const spy = vi.fn();
		ObjectAPI.forEach({}, spy);
		expect(spy).not.toHaveBeenCalled();
	});
});

describe('ObjectAPI.toArray', () => {
	it('maps entries to key/value records', () => {
		expect(ObjectAPI.toArray({ a: 1, b: 2 })).toEqual([
			{ key: 'a', value: 1 },
			{ key: 'b', value: 2 },
		]);
	});

	it('spreads the value when no value property is given', () => {
		expect(ObjectAPI.toArray({ a: { x: 1 } }, 'id', null)).toEqual([{ id: 'a', x: 1 }]);
	});
});

describe('ObjectAPI.overwrite', () => {
	it('merges at the root without mutating', () => {
		const state = { a: 1, b: 2 };
		expect(ObjectAPI.overwrite(state, { b: 3 })).toEqual({ a: 1, b: 3 });
		expect(state).toEqual({ a: 1, b: 2 });
	});

	it('merges at a nested scope and creates missing levels', () => {
		expect(ObjectAPI.overwrite({ a: { b: { c: 1 } } }, { c: 2 }, 'a.b')).toEqual({ a: { b: { c: 2 } } });
		expect(ObjectAPI.overwrite({}, { c: 2 }, 'a.b')).toEqual({ a: { b: { c: 2 } } });
	});

	// Regression: `if (!payload)` discarded falsy-but-present payloads.
	it('accepts falsy payloads instead of discarding them', () => {
		expect(ObjectAPI.overwrite({ a: { b: 1 } }, false, 'a')).toEqual({ a: { b: 1 } });
		expect(ObjectAPI.overwrite({ a: 1 }, { a: 0 })).toEqual({ a: 0 });
		expect(ObjectAPI.overwrite({ a: 1 }, { a: '' })).toEqual({ a: '' });
	});

	it('is a no-op for null / undefined payloads', () => {
		const state = { a: 1 };
		expect(ObjectAPI.overwrite(state, null)).toBe(state);
		expect(ObjectAPI.overwrite(state, undefined)).toBe(state);
	});

	// Regression: a `__proto__` scope could pollute Object.prototype.
	it('refuses prototype-polluting scopes', () => {
		expect(() => ObjectAPI.overwrite({}, { polluted: true }, '__proto__')).toThrow(TypeError);
		expect(() => ObjectAPI.overwrite({}, { polluted: true }, 'a.constructor.prototype')).toThrow(TypeError);
		expect(({} as Record<string, unknown>).polluted).toBeUndefined();
	});
});

describe('ObjectAPI path access', () => {
	const source = { a: { b: { c: 42 } }, list: [{ id: 1 }] };

	it('get reads nested paths and falls back', () => {
		expect(ObjectAPI.get(source, 'a.b.c')).toBe(42);
		expect(ObjectAPI.get(source, 'a.x.c')).toBeUndefined();
		expect(ObjectAPI.get(source, 'a.x.c', 'none')).toBe('none');
		expect(ObjectAPI.get(source, 'list.0.id')).toBe(1);
	});

	it('get is safe on null / undefined roots', () => {
		expect(ObjectAPI.get(null, 'a.b')).toBeUndefined();
		expect(ObjectAPI.get(undefined, 'a.b', 1)).toBe(1);
	});

	it('set writes immutably', () => {
		const updated = ObjectAPI.set(source, 'a.b.c', 7);
		expect(updated.a.b.c).toBe(7);
		expect(source.a.b.c).toBe(42);
	});

	it('set creates missing levels', () => {
		expect(ObjectAPI.set({}, 'x.y', 1)).toEqual({ x: { y: 1 } });
	});

	it('has distinguishes a missing key from an undefined value', () => {
		expect(ObjectAPI.has({ a: undefined }, 'a')).toBe(true);
		expect(ObjectAPI.has({ a: undefined }, 'b')).toBe(false);
		expect(ObjectAPI.has(source, 'a.b.c')).toBe(true);
		expect(ObjectAPI.has(source, 'a.b.z')).toBe(false);
	});

	it('refuses unsafe paths everywhere', () => {
		expect(() => ObjectAPI.get({}, '__proto__')).toThrow(TypeError);
		expect(() => ObjectAPI.set({}, '__proto__.x', 1)).toThrow(TypeError);
		expect(() => ObjectAPI.has({}, 'constructor')).toThrow(TypeError);
	});
});

describe('ObjectAPI shape helpers', () => {
	const source = { a: 1, b: 2, c: 3 };

	it('pick / omit select keys without mutating', () => {
		expect(ObjectAPI.pick(source, ['a', 'c'])).toEqual({ a: 1, c: 3 });
		expect(ObjectAPI.omit(source, ['a'])).toEqual({ b: 2, c: 3 });
		expect(source).toEqual({ a: 1, b: 2, c: 3 });
	});

	it('pick ignores absent keys', () => {
		expect(ObjectAPI.pick(source, ['a', 'zz' as 'a'])).toEqual({ a: 1 });
	});

	it('entries / fromEntries round-trip', () => {
		expect(ObjectAPI.fromEntries(ObjectAPI.entries(source))).toEqual(source);
	});

	it('fromEntries drops prototype-polluting keys', () => {
		const result = ObjectAPI.fromEntries([['__proto__', { polluted: true }] as const]);
		expect(result).toEqual({});
		expect(({} as Record<string, unknown>).polluted).toBeUndefined();
	});

	it('mapValues / filterKeys transform', () => {
		expect(ObjectAPI.mapValues(source, (value) => value * 2)).toEqual({ a: 2, b: 4, c: 6 });
		expect(ObjectAPI.filterKeys(source, (_key, value) => value > 1)).toEqual({ b: 2, c: 3 });
	});

	it('isEmpty covers every container', () => {
		expect(ObjectAPI.isEmpty(null)).toBe(true);
		expect(ObjectAPI.isEmpty(undefined)).toBe(true);
		expect(ObjectAPI.isEmpty({})).toBe(true);
		expect(ObjectAPI.isEmpty([])).toBe(true);
		expect(ObjectAPI.isEmpty('')).toBe(true);
		expect(ObjectAPI.isEmpty(new Map())).toBe(true);
		expect(ObjectAPI.isEmpty({ a: 1 })).toBe(false);
		expect(ObjectAPI.isEmpty(0)).toBe(false);
	});
});

describe('ObjectAPI.deepClone', () => {
	it('clones nested plain data', () => {
		const source = { a: { b: [1, { c: 2 }] } };
		const clone = ObjectAPI.deepClone(source);

		expect(clone).toEqual(source);
		expect(clone.a).not.toBe(source.a);
		expect(clone.a.b).not.toBe(source.a.b);
	});

	it('clones Date, Map, Set and RegExp', () => {
		const date = new Date(0);
		const clone = ObjectAPI.deepClone({ date, map: new Map([['k', 1]]), set: new Set([1]), re: /x/g });

		expect(clone.date).toEqual(date);
		expect(clone.date).not.toBe(date);
		expect(clone.map.get('k')).toBe(1);
		expect(clone.set.has(1)).toBe(true);
		expect(clone.re.source).toBe('x');
	});

	it('survives circular references', () => {
		const source: Record<string, unknown> = { a: 1 };
		source.self = source;

		const clone = ObjectAPI.deepClone(source);
		expect(clone.self).toBe(clone);
	});

	it('passes primitives through', () => {
		expect(ObjectAPI.deepClone(null)).toBeNull();
		expect(ObjectAPI.deepClone(5)).toBe(5);
	});
});

describe('ObjectAPI.deepMerge', () => {
	it('merges nested plain objects with source winning', () => {
		expect(ObjectAPI.deepMerge({ a: { x: 1, y: 2 } }, { a: { y: 3 } })).toEqual({ a: { x: 1, y: 3 } });
	});

	it('replaces arrays rather than concatenating them', () => {
		expect(ObjectAPI.deepMerge({ list: [1, 2] }, { list: [3] })).toEqual({ list: [3] });
	});

	it('does not mutate either input', () => {
		const target = { a: { x: 1 } };
		const source = { a: { y: 2 } };
		ObjectAPI.deepMerge(target, source);

		expect(target).toEqual({ a: { x: 1 } });
		expect(source).toEqual({ a: { y: 2 } });
	});

	it('ignores prototype-polluting keys', () => {
		ObjectAPI.deepMerge({}, JSON.parse('{"__proto__":{"polluted":true}}'));
		expect(({} as Record<string, unknown>).polluted).toBeUndefined();
	});
});

describe('ObjectAPI.isEqual', () => {
	it('compares plain data structurally', () => {
		expect(ObjectAPI.isEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
		expect(ObjectAPI.isEqual({ a: 1 }, { a: 2 })).toBe(false);
		expect(ObjectAPI.isEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
	});

	it('compares Date, Map and Set', () => {
		expect(ObjectAPI.isEqual(new Date(5), new Date(5))).toBe(true);
		expect(ObjectAPI.isEqual(new Date(5), new Date(6))).toBe(false);
		expect(ObjectAPI.isEqual(new Map([['a', 1]]), new Map([['a', 1]]))).toBe(true);
		expect(ObjectAPI.isEqual(new Set([1]), new Set([2]))).toBe(false);
	});

	it('handles primitives and NaN', () => {
		expect(ObjectAPI.isEqual(NaN, NaN)).toBe(true);
		expect(ObjectAPI.isEqual(null, undefined)).toBe(false);
		expect(ObjectAPI.isEqual([1], { 0: 1 })).toBe(false);
	});
});

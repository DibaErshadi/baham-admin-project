import { describe, expect, it } from 'vitest';

import { ArrayAPI } from '@/helper/array-api/array-api';

type Row = { id: number; name: string; city: string };

const rows: Row[] = [
	{ id: 1, name: 'Ali', city: 'Tehran' },
	{ id: 2, name: 'sara', city: 'Shiraz' },
	{ id: 3, name: 'Reza', city: 'tehran' },
];

describe('ArrayAPI.chunk', () => {
	it('splits into fixed-size chunks and keeps the remainder', () => {
		expect(ArrayAPI.chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
	});

	it('defaults to chunks of one and handles an empty input', () => {
		expect(ArrayAPI.chunk([1, 2])).toEqual([[1], [2]]);
		expect(ArrayAPI.chunk([])).toEqual([]);
		expect(ArrayAPI.chunk()).toEqual([]);
	});

	// Regression: a non-positive size used to loop forever.
	it('throws instead of looping forever on a non-positive or fractional size', () => {
		expect(() => ArrayAPI.chunk([1, 2], 0)).toThrow(RangeError);
		expect(() => ArrayAPI.chunk([1, 2], -1)).toThrow(RangeError);
		expect(() => ArrayAPI.chunk([1, 2], 1.5)).toThrow(RangeError);
	});

	it('does not mutate the input', () => {
		const input = [1, 2, 3];
		ArrayAPI.chunk(input, 2);
		expect(input).toEqual([1, 2, 3]);
	});
});

describe('ArrayAPI.findInObject', () => {
	it('finds by property value and returns null when absent', () => {
		expect(ArrayAPI.findInObject(rows, 'id', 2)).toEqual(rows[1]);
		expect(ArrayAPI.findInObject(rows, 'id', 99)).toBeNull();
		expect(ArrayAPI.findInObject()).toBeNull();
	});
});

describe('ArrayAPI.filterByProperties', () => {
	// Regression: the OR branch returned the `find` result, not a boolean.
	it('returns matching items (OR by default)', () => {
		const result = ArrayAPI.filterByProperties(rows, { name: 'ali', city: 'shiraz' });
		expect(result).toEqual([rows[0], rows[1]]);
	});

	it('requires every criterion in AND mode', () => {
		expect(ArrayAPI.filterByProperties(rows, { name: 'reza', city: 'tehran' }, { selectMethod: 'AND' })).toEqual([
			rows[2],
		]);
		expect(ArrayAPI.filterByProperties(rows, { name: 'reza', city: 'shiraz' }, { selectMethod: 'AND' })).toEqual([]);
	});

	// Regression: `caseSensitive: true` used to lower-case both sides, i.e. it was inverted.
	it('honours caseSensitive in the documented direction', () => {
		expect(ArrayAPI.filterByProperties(rows, { name: 'ali' }, { caseSensitive: true })).toEqual([]);
		expect(ArrayAPI.filterByProperties(rows, { name: 'Ali' }, { caseSensitive: true })).toEqual([rows[0]]);
	});

	it('supports exactMatch', () => {
		expect(ArrayAPI.filterByProperties(rows, { city: 'tehran' }, { exactMatch: true })).toEqual([rows[0], rows[2]]);
		expect(ArrayAPI.filterByProperties(rows, { city: 'teh' }, { exactMatch: true })).toEqual([]);
	});

	// Regression: an empty criterion used to match every item in OR mode.
	it('skips empty criteria rather than matching everything', () => {
		const result = ArrayAPI.filterByProperties(rows, { name: '', city: 'shiraz' }, { skipIfValueIsEmpty: true });
		expect(result).toEqual([rows[1]]);
	});

	it('returns a copy when every criterion is skipped', () => {
		const result = ArrayAPI.filterByProperties(rows, { name: '' }, { skipIfValueIsEmpty: true });
		expect(result).toEqual(rows);
		expect(result).not.toBe(rows);
	});

	// Regression: an unknown selectMethod fell through and returned `undefined` per item.
	it('throws on an unknown selectMethod', () => {
		expect(() =>
			ArrayAPI.filterByProperties(rows, { name: 'ali' }, { selectMethod: 'XOR' as unknown as 'AND' }),
		).toThrow(TypeError);
	});
});

describe('ArrayAPI.sortAlphabetically', () => {
	// Regression: `Array.prototype.sort` mutated the caller's array.
	it('returns a new array and leaves the input untouched', () => {
		const input = [{ name: 'ب' }, { name: 'الف' }];
		const sorted = ArrayAPI.sortAlphabetically(input, 'name');

		expect(sorted.map((item) => item.name)).toEqual(['الف', 'ب']);
		expect(input.map((item) => item.name)).toEqual(['ب', 'الف']);
	});

	it('collates Persian text and supports descending order', () => {
		const input = [{ n: 'پ' }, { n: 'ا' }, { n: 'ب' }];
		expect(ArrayAPI.sortAlphabetically(input, 'n').map((i) => i.n)).toEqual(['ا', 'ب', 'پ']);
		expect(ArrayAPI.sortAlphabetically(input, 'n', false).map((i) => i.n)).toEqual(['پ', 'ب', 'ا']);
	});

	it('keeps equal keys in their input order', () => {
		const input = [
			{ n: 'a', id: 1 },
			{ n: 'a', id: 2 },
			{ n: 'a', id: 3 },
		];
		expect(ArrayAPI.sortAlphabetically(input, 'n').map((i) => i.id)).toEqual([1, 2, 3]);
	});

	it('handles an empty list', () => {
		expect(ArrayAPI.sortAlphabetically()).toEqual([]);
	});
});

describe('ArrayAPI uniqueness and grouping', () => {
	it('unique / uniqueBy keep the first occurrence', () => {
		expect(ArrayAPI.unique([1, 2, 2, 3, 1])).toEqual([1, 2, 3]);
		expect(ArrayAPI.uniqueBy(rows.concat(rows[0] as Row), (row) => row.id)).toHaveLength(3);
		expect(ArrayAPI.unique()).toEqual([]);
	});

	it('groupBy collects items per key', () => {
		expect(ArrayAPI.groupBy(rows, (row) => row.city.toLowerCase())).toEqual({
			tehran: [rows[0], rows[2]],
			shiraz: [rows[1]],
		});
		expect(ArrayAPI.groupBy([], () => 'x')).toEqual({});
	});

	it('keyBy lets the last duplicate win', () => {
		expect(ArrayAPI.keyBy(rows, (row) => row.city.toLowerCase()).tehran).toEqual(rows[2]);
	});

	it('countBy counts per key', () => {
		expect(ArrayAPI.countBy(rows, (row) => row.city.toLowerCase())).toEqual({ tehran: 2, shiraz: 1 });
	});

	it('partition splits on the predicate', () => {
		expect(ArrayAPI.partition([1, 2, 3, 4], (n) => n % 2 === 0)).toEqual([
			[2, 4],
			[1, 3],
		]);
	});
});

describe('ArrayAPI access and aggregation', () => {
	it('compact drops falsy values', () => {
		expect(ArrayAPI.compact([0, 1, '', 'a', null, undefined, false, NaN])).toEqual([1, 'a']);
	});

	it('first / last handle the empty case', () => {
		expect(ArrayAPI.first([1, 2])).toBe(1);
		expect(ArrayAPI.last([1, 2])).toBe(2);
		expect(ArrayAPI.first([])).toBeUndefined();
		expect(ArrayAPI.last([])).toBeUndefined();
	});

	it('sum / sumBy add up, empty is 0', () => {
		expect(ArrayAPI.sum([1, 2, 3])).toBe(6);
		expect(ArrayAPI.sum([])).toBe(0);
		expect(ArrayAPI.sumBy(rows, (row) => row.id)).toBe(6);
	});

	it('minBy / maxBy return the item, undefined when empty', () => {
		expect(ArrayAPI.minBy(rows, (row) => row.id)).toEqual(rows[0]);
		expect(ArrayAPI.maxBy(rows, (row) => row.id)).toEqual(rows[2]);
		expect(ArrayAPI.maxBy([], () => 0)).toBeUndefined();
	});

	it('minBy / maxBy ignore NaN scores', () => {
		expect(ArrayAPI.maxBy([1, 2, 3], (n) => (n === 3 ? NaN : n))).toBe(2);
	});
});

describe('ArrayAPI set operations', () => {
	it('difference / differenceBy exclude matches', () => {
		expect(ArrayAPI.difference([1, 2, 3], [2])).toEqual([1, 3]);
		expect(ArrayAPI.differenceBy(rows, [rows[0] as Row], (row) => row.id).map((r) => r.id)).toEqual([2, 3]);
	});

	it('intersection / intersectionBy keep shared, de-duplicated items', () => {
		expect(ArrayAPI.intersection([1, 2, 2, 3], [2, 3, 4])).toEqual([2, 3]);
		expect(ArrayAPI.intersectionBy(rows, [rows[1] as Row], (row) => row.id).map((r) => r.id)).toEqual([2]);
	});

	it('does not mutate its inputs', () => {
		const a = [1, 2, 3];
		const b = [2];
		ArrayAPI.difference(a, b);
		ArrayAPI.intersection(a, b);
		expect(a).toEqual([1, 2, 3]);
		expect(b).toEqual([2]);
	});
});

describe('ArrayAPI immutable edits', () => {
	it('move relocates an item without mutating', () => {
		const input = ['a', 'b', 'c'];
		expect(ArrayAPI.move(input, 0, 2)).toEqual(['b', 'c', 'a']);
		expect(input).toEqual(['a', 'b', 'c']);
	});

	it('move returns a plain copy for out-of-range indexes', () => {
		const input = ['a', 'b'];
		const result = ArrayAPI.move(input, 5, 0);
		expect(result).toEqual(input);
		expect(result).not.toBe(input);
	});

	it('toggle adds when absent and removes when present', () => {
		expect(ArrayAPI.toggle([1, 2], 3)).toEqual([1, 2, 3]);
		expect(ArrayAPI.toggle([1, 2, 3], 2)).toEqual([1, 3]);
	});

	it('upsert replaces by key or appends', () => {
		const updated = ArrayAPI.upsert(rows, { id: 2, name: 'SARA', city: 'Yazd' }, (row) => row.id);
		expect(updated[1]?.city).toBe('Yazd');
		expect(updated).toHaveLength(3);

		const appended = ArrayAPI.upsert(rows, { id: 9, name: 'New', city: 'Qom' }, (row) => row.id);
		expect(appended).toHaveLength(4);
		expect(rows).toHaveLength(3);
	});
});

describe('ArrayAPI generation', () => {
	it('builds ranges with an exclusive end', () => {
		expect(ArrayAPI.range(3)).toEqual([0, 1, 2]);
		expect(ArrayAPI.range(1, 4)).toEqual([1, 2, 3]);
		expect(ArrayAPI.range(0, 10, 3)).toEqual([0, 3, 6, 9]);
	});

	it('walks backwards with a negative step and is empty on a mismatched direction', () => {
		expect(ArrayAPI.range(3, 0, -1)).toEqual([3, 2, 1]);
		expect(ArrayAPI.range(0, 3, -1)).toEqual([]);
	});

	it('throws on a zero or non-finite step', () => {
		expect(() => ArrayAPI.range(0, 3, 0)).toThrow(RangeError);
		expect(() => ArrayAPI.range(0, 3, Number.NaN)).toThrow(RangeError);
		expect(() => ArrayAPI.range(0, Number.POSITIVE_INFINITY)).toThrow(RangeError);
	});

	it('zip pairs up to the longer input', () => {
		expect(ArrayAPI.zip([1, 2], ['a'])).toEqual([
			[1, 'a'],
			[2, undefined],
		]);
	});

	it('shuffle is deterministic with an injected random and never mutates', () => {
		const input = [1, 2, 3, 4];
		const shuffled = ArrayAPI.shuffle(input, () => 0);

		expect(shuffled).toHaveLength(4);
		expect([...shuffled].sort()).toEqual([1, 2, 3, 4]);
		expect(input).toEqual([1, 2, 3, 4]);
		expect(ArrayAPI.shuffle(input, () => 0)).toEqual(shuffled);
	});
});

describe('ArrayAPI.sortBy', () => {
	it('sorts by a computed key without mutating', () => {
		const input = [{ n: 3 }, { n: 1 }, { n: 2 }];
		expect(ArrayAPI.sortBy(input, (item) => item.n).map((i) => i.n)).toEqual([1, 2, 3]);
		expect(ArrayAPI.sortBy(input, (item) => item.n, false).map((i) => i.n)).toEqual([3, 2, 1]);
		expect(input.map((i) => i.n)).toEqual([3, 1, 2]);
	});

	it('keeps equal keys stable', () => {
		const input = [
			{ k: 1, id: 'a' },
			{ k: 1, id: 'b' },
		];
		expect(ArrayAPI.sortBy(input, (item) => item.k).map((i) => i.id)).toEqual(['a', 'b']);
	});
});

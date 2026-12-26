import { describe, expect, it } from 'vitest';

import { MathAPI } from '@/helper/math-api/math-api';

describe('MathAPI arithmetic', () => {
	it('adds and subtracts without float drift', () => {
		expect(MathAPI.plus(0.1, 0.2)).toBe(0.3);
		expect(MathAPI.subtract(0.3, 0.1)).toBe(0.2);
	});

	it('multiplies and divides', () => {
		expect(MathAPI.multiply(1.1, 3)).toBe(3.3);
		expect(MathAPI.divide(10, 4)).toBe(2.5);
	});

	it('accepts numeric strings', () => {
		expect(MathAPI.plus('1.5', '2.5')).toBe(4);
		expect(MathAPI.multiply('2', 3)).toBe(6);
	});

	it('reads non-numeric and non-finite inputs as 0', () => {
		expect(MathAPI.plus('abc', 5)).toBe(5);
		expect(MathAPI.plus(Number.NaN, 5)).toBe(5);
		expect(MathAPI.plus(Number.POSITIVE_INFINITY, 5)).toBe(5);
	});

	// Regression: the vendored engine throws on a zero divisor; the class contract is 0.
	it('returns 0 for division by zero', () => {
		expect(MathAPI.divide(10, 0)).toBe(0);
		expect(MathAPI.divide(10, '0')).toBe(0);
		expect(MathAPI.divide(10, 'abc')).toBe(0);
	});

	it('keeps the deprecated multipy alias equivalent to multiply', () => {
		expect(MathAPI.multipy(1.1, 3)).toBe(MathAPI.multiply(1.1, 3));
	});
});

describe('MathAPI.separate', () => {
	it('groups with the default separator', () => {
		expect(MathAPI.separate(1234567)).toBe('1,234,567');
	});

	it('supports a custom separator', () => {
		expect(MathAPI.separate(1234567, 3, ' ')).toBe('1 234 567');
	});

	it('returns empty and non-numeric input unchanged', () => {
		expect(MathAPI.separate('')).toBe('');
		expect(MathAPI.separate('abc')).toBe('abc');
	});

	it('keeps the deprecated seperate alias equivalent', () => {
		expect(MathAPI.seperate(1234567)).toBe(MathAPI.separate(1234567));
	});
});

describe('MathAPI.getDifferencePercent', () => {
	it('computes the relative difference in percent', () => {
		expect(MathAPI.getDifferencePercent(200, 150)).toBe(25);
		expect(MathAPI.getDifferencePercent(100, 150)).toBe(-50);
	});

	// Regression: dividing by a zero base used to reach the engine and throw.
	it('returns 0 when the base is 0 or not numeric', () => {
		expect(MathAPI.getDifferencePercent(0, 150)).toBe(0);
		expect(MathAPI.getDifferencePercent('abc', 150)).toBe(0);
	});
});

describe('MathAPI.groupOperation', () => {
	it('folds a list with the named operation', () => {
		expect(MathAPI.groupOperation('plus', 1, 2, 3)).toBe(6);
		expect(MathAPI.groupOperation('subtract', 10, 3, 2)).toBe(5);
		expect(MathAPI.groupOperation('multiply', 2, 3, 4)).toBe(24);
		expect(MathAPI.groupOperation('divide', 100, 5, 2)).toBe(10);
	});

	it('accepts the legacy misspelled operation name', () => {
		expect(MathAPI.groupOperation('multipy', 2, 3)).toBe(6);
	});

	it('returns 0 for an unknown operation or no numbers', () => {
		expect(MathAPI.groupOperation('mod' as 'plus', 1, 2)).toBe(0);
		expect(MathAPI.groupOperation('plus')).toBe(0);
	});

	it('returns the single value untouched', () => {
		expect(MathAPI.groupOperation('plus', 5)).toBe(5);
	});
});

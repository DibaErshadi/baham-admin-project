import { describe, expect, it } from 'vitest';

import { Convert } from '@/helper/convert/convert';

describe('Convert.faDigitToEn', () => {
	it('replaces Persian digits with ASCII digits', () => {
		expect(Convert.faDigitToEn('۰۱۲۳۴۵۶۷۸۹')).toBe('0123456789');
	});

	it('leaves non-Persian characters untouched', () => {
		expect(Convert.faDigitToEn('کد ۱۲a۳')).toBe('کد 12a3');
	});

	it('accepts numbers and an empty default', () => {
		expect(Convert.faDigitToEn(42)).toBe('42');
		expect(Convert.faDigitToEn()).toBe('');
	});
});

describe('Convert.addThousandSeparator', () => {
	it('groups the integer part with commas by default', () => {
		expect(Convert.addThousandSeparator(1234567)).toBe('1,234,567');
		expect(Convert.addThousandSeparator('1000')).toBe('1,000');
	});

	it('keeps the decimal part ungrouped', () => {
		expect(Convert.addThousandSeparator('1234567.89')).toBe('1,234,567.89');
	});

	it('preserves a leading minus sign', () => {
		expect(Convert.addThousandSeparator(-1234567)).toBe('-1,234,567');
	});

	it('supports a custom separator', () => {
		expect(Convert.addThousandSeparator(1234567, ' ')).toBe('1 234 567');
	});

	it('returns non-numeric or empty input unchanged', () => {
		expect(Convert.addThousandSeparator('')).toBe('');
		expect(Convert.addThousandSeparator('abc')).toBe('abc');
	});
});

describe('Convert.enDigitToFa', () => {
	it('replaces ASCII digits with Persian digits', () => {
		expect(Convert.enDigitToFa('0123456789')).toBe('۰۱۲۳۴۵۶۷۸۹');
	});

	it('accepts numbers and leaves other characters alone', () => {
		expect(Convert.enDigitToFa(42)).toBe('۴۲');
		expect(Convert.enDigitToFa('a1b')).toBe('a۱b');
		expect(Convert.enDigitToFa()).toBe('');
	});

	it('round-trips with faDigitToEn', () => {
		expect(Convert.faDigitToEn(Convert.enDigitToFa('2026'))).toBe('2026');
	});
});

describe('Convert.arabicCharToFa', () => {
	it('normalizes Arabic letters and digits', () => {
		expect(Convert.arabicCharToFa('كيف')).toBe('کیف');
		expect(Convert.arabicCharToFa('١٢٣')).toBe('123');
	});

	it('accepts numbers and an empty default', () => {
		expect(Convert.arabicCharToFa(7)).toBe('7');
		expect(Convert.arabicCharToFa()).toBe('');
	});
});

describe('Convert.colorToRgb', () => {
	it('parses 3, 6 and 8 digit hex', () => {
		expect(Convert.colorToRgb('#fff')).toEqual([255, 255, 255]);
		expect(Convert.colorToRgb('#102030')).toEqual([16, 32, 48]);
		expect(Convert.colorToRgb('#10203040')).toEqual([16, 32, 48]);
	});

	it('parses rgb() and rgba()', () => {
		expect(Convert.colorToRgb('rgb(1, 2, 3)')).toEqual([1, 2, 3]);
		expect(Convert.colorToRgb('rgba(1, 2, 3, 0.5)')).toEqual([1, 2, 3]);
	});

	it('returns null for anything else', () => {
		expect(Convert.colorToRgb('nope')).toBeNull();
		expect(Convert.colorToRgb('')).toBeNull();
	});
});

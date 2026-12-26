import { describe, expect, it } from 'vitest';

import { StringAPI } from '@/helper/string-api/string-api';

describe('StringAPI.camelize', () => {
	it('camelizes words and drops whitespace', () => {
		expect(StringAPI.camelize('hello world')).toBe('helloWorld');
	});

	it('returns an empty string for a non-string input', () => {
		expect(StringAPI.camelize(null)).toBe('');
		expect(StringAPI.camelize(undefined)).toBe('');
		expect(StringAPI.camelize(12)).toBe('');
	});
});

describe('StringAPI case helpers', () => {
	it('capitalize only touches the first character', () => {
		expect(StringAPI.capitalize('hello world')).toBe('Hello world');
		expect(StringAPI.capitalize('')).toBe('');
		expect(StringAPI.capitalize(null)).toBe('');
	});

	it('kebabCase / snakeCase split on separators and case boundaries', () => {
		expect(StringAPI.kebabCase('helloWorld again')).toBe('hello-world-again');
		expect(StringAPI.kebabCase('Hello_World-again')).toBe('hello-world-again');
		expect(StringAPI.snakeCase('helloWorld')).toBe('hello_world');
		expect(StringAPI.kebabCase('')).toBe('');
	});

	it('pascalCase joins capitalized words', () => {
		expect(StringAPI.pascalCase('hello world')).toBe('HelloWorld');
		expect(StringAPI.pascalCase('user-id_2')).toBe('UserId2');
	});
});

describe('StringAPI.truncate', () => {
	it('cuts to the budget including the suffix', () => {
		expect(StringAPI.truncate('abcdefgh', 5)).toBe('abcd…');
		expect(StringAPI.truncate('abc', 5)).toBe('abc');
		expect(StringAPI.truncate('abcdef', 4, '...')).toBe('a...');
	});

	it('falls back to a hard cut when the suffix does not fit', () => {
		expect(StringAPI.truncate('abcdef', 2, '...')).toBe('ab');
	});

	it('rejects a negative length', () => {
		expect(() => StringAPI.truncate('abc', -1)).toThrow(RangeError);
	});
});

describe('StringAPI.slugify', () => {
	it('slugs latin text', () => {
		expect(StringAPI.slugify('  Hello   World! ')).toBe('hello-world');
	});

	it('keeps Persian letters instead of emptying the slug', () => {
		expect(StringAPI.slugify('سلام دنیا')).toBe('سلام-دنیا');
	});

	it('normalizes Arabic forms and half spaces', () => {
		expect(StringAPI.slugify('كتاب می‌شود')).toBe('کتاب-می-شود');
	});

	it('supports a custom separator and empty input', () => {
		expect(StringAPI.slugify('a b', '_')).toBe('a_b');
		expect(StringAPI.slugify('')).toBe('');
		expect(StringAPI.slugify(null)).toBe('');
	});
});

describe('StringAPI.stripHtml', () => {
	it('removes tags and collapses whitespace', () => {
		expect(StringAPI.stripHtml('<p>Hello <b>World</b></p>')).toBe('Hello World');
	});

	it('drops script and style bodies', () => {
		expect(StringAPI.stripHtml('a<script>alert(1)</script>b')).toBe('a b');
		expect(StringAPI.stripHtml('a<style>.x{color:red}</style>b')).toBe('a b');
	});

	it('handles empty input', () => {
		expect(StringAPI.stripHtml('')).toBe('');
	});
});

describe('StringAPI.mask', () => {
	it('hides the middle', () => {
		expect(StringAPI.mask('09123456789', 4, 2)).toBe('0912*****89');
		expect(StringAPI.mask('abc', 0, 0, '#')).toBe('###');
	});

	it('returns the input when nothing would be hidden', () => {
		expect(StringAPI.mask('abc', 2, 2)).toBe('abc');
	});

	it('rejects negative bounds', () => {
		expect(() => StringAPI.mask('abc', -1, 0)).toThrow(RangeError);
	});
});

describe('StringAPI small helpers', () => {
	it('padNumber left-pads', () => {
		expect(StringAPI.padNumber(7, 3)).toBe('007');
		expect(StringAPI.padNumber('12', 2)).toBe('12');
		expect(StringAPI.padNumber(5, 3, '-')).toBe('--5');
	});

	it('escapeRegExp neutralizes metacharacters', () => {
		const escaped = StringAPI.escapeRegExp('a.b*c');
		expect(new RegExp(escaped).test('a.b*c')).toBe(true);
		expect(new RegExp(escaped).test('axbxc')).toBe(false);
	});

	it('normalizeWhitespace collapses and trims', () => {
		expect(StringAPI.normalizeWhitespace('  a \n\t b  ')).toBe('a b');
	});

	it('isEmpty covers blank and non-string values', () => {
		expect(StringAPI.isEmpty('')).toBe(true);
		expect(StringAPI.isEmpty('   ')).toBe(true);
		expect(StringAPI.isEmpty(null)).toBe(true);
		expect(StringAPI.isEmpty('a')).toBe(false);
	});
});

describe('StringAPI Persian helpers', () => {
	it('converts digits in both directions', () => {
		expect(StringAPI.toPersianDigits('2026')).toBe('۲۰۲۶');
		expect(StringAPI.toEnglishDigits('۲۰۲۶')).toBe('2026');
		expect(StringAPI.toEnglishDigits('٢٠٢٦')).toBe('2026');
		expect(StringAPI.toPersianDigits(7)).toBe('۷');
	});

	it('normalizes Arabic characters', () => {
		expect(StringAPI.normalizePersianCharacters('كيف')).toBe('کیف');
	});

	it('normalizeHalfSpace collapses spacing around ZWNJ', () => {
		expect(StringAPI.normalizeHalfSpace('می \u200c شود')).toBe('می\u200cشود');
		expect(StringAPI.normalizeHalfSpace('می\u200c\u200cشود')).toBe('می\u200cشود');
		expect(StringAPI.normalizeHalfSpace('')).toBe('');
	});

	it('leaves ordinary Persian text unchanged', () => {
		expect(StringAPI.normalizeWhitespace('سلام دنیا')).toBe('سلام دنیا');
	});
});

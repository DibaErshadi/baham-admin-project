// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';

import { CookieAPI } from '@/helper/cookie-api/cookie-api';

const clearCookies = () => {
	CookieAPI.getAllCookies().forEach((cookie) => CookieAPI.deleteItem(cookie.name));
};

describe('CookieAPI', () => {
	beforeEach(clearCookies);

	it('writes and reads a cookie', () => {
		CookieAPI.setItem({ name: 'a', value: '1' });

		expect(CookieAPI.getItem('a')).toEqual({ name: 'a', value: '1' });
		expect(CookieAPI.has('a')).toBe(true);
	});

	it('encodes and decodes the name and value', () => {
		CookieAPI.setItem({ name: 'نام', value: 'مقدار فارسی' });

		expect(CookieAPI.getItem('نام')?.value).toBe('مقدار فارسی');
	});

	// Regression: splitting on every `=` truncated any value containing one.
	it('keeps a value that contains "="', () => {
		CookieAPI.setItem({ name: 'sealed', value: 'YWJj==' });

		expect(CookieAPI.getItem('sealed')?.value).toBe('YWJj==');
	});

	it('lists every cookie and returns null for a missing one', () => {
		CookieAPI.setItem({ name: 'a', value: '1' });
		CookieAPI.setItem({ name: 'b', value: '2' });

		expect(
			CookieAPI.getAllCookies()
				.map((c) => c.name)
				.sort(),
		).toEqual(['a', 'b']);
		expect(CookieAPI.getItem('nope')).toBeNull();
		expect(CookieAPI.has('nope')).toBe(false);
	});

	// Regression: the guard fired for a *valid* date and let invalid ones through.
	it('accepts a valid expiry and rejects an invalid one', () => {
		expect(() => CookieAPI.setItem({ name: 'a', value: '1', expire: '2030-01-01' })).not.toThrow();
		expect(() => CookieAPI.setItem({ name: 'a', value: '1', expire: new Date(2030, 0, 1) })).not.toThrow();
		expect(() => CookieAPI.setItem({ name: 'a', value: '1', expire: Date.now() })).not.toThrow();
		expect(() => CookieAPI.setItem({ name: 'a', value: '1', expire: 'not-a-date' })).toThrow(TypeError);
	});

	it('requires a name', () => {
		expect(() => CookieAPI.setItem({ name: '', value: '1' })).toThrow(TypeError);
	});

	it('deletes a cookie', () => {
		CookieAPI.setItem({ name: 'a', value: '1' });
		CookieAPI.deleteItem('a');

		expect(CookieAPI.getItem('a')).toBeNull();
	});

	it('drops an already expired cookie on write', () => {
		CookieAPI.setItem({ name: 'gone', value: '1', expire: new Date(0) });

		expect(CookieAPI.getItem('gone')).toBeNull();
	});
});

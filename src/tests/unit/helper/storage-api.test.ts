// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LocalStorageAPI } from '@/helper/local-storage-api/local-storage-api';
import { SessionStorageAPI } from '@/helper/session-storage-api/session-storage-api';

describe.each([
	['LocalStorageAPI', LocalStorageAPI, () => window.localStorage],
	['SessionStorageAPI', SessionStorageAPI, () => window.sessionStorage],
] as const)('%s', (_name, API, store) => {
	beforeEach(() => {
		store().clear();
	});

	it('reports support in a browser', () => {
		expect(API.isSupported()).toBe(true);
	});

	it('round-trips a simple value', () => {
		expect(API.setItem('k', 'v')).toBe(true);
		expect(API.getItem('k')).toBe('v');
	});

	it('round-trips JSON', () => {
		API.setItem('k', { a: 1 }, 'json');
		expect(API.getItem<{ a: number }>('k', 'json')).toEqual({ a: 1 });
	});

	it('ignores an empty key', () => {
		expect(API.setItem('', 'v')).toBe(false);
		expect(API.getItem('')).toBeNull();
	});

	it('returns null for a missing key', () => {
		expect(API.getItem('nope')).toBeNull();
		expect(API.getItem('nope', 'json')).toBeNull();
	});

	// Regression: a corrupt JSON value and a missing key both answered `null`.
	it('separates a missing key from a corrupt value', () => {
		store().setItem('broken', '{oops');

		expect(API.read('missing')).toEqual({ status: 'missing' });
		expect(API.read('broken')).toEqual({ status: 'invalid', raw: '{oops' });
		expect(API.read<{ a: number }>('missing').status).not.toBe('invalid');

		API.setItem('good', { a: 1 }, 'json');
		expect(API.read<{ a: number }>('good')).toEqual({ status: 'ok', value: { a: 1 } });
	});

	it('keeps an empty string distinguishable from a missing key', () => {
		API.setItem('empty', '');

		expect(API.readRaw('empty')).toEqual({ status: 'ok', value: '' });
		expect(API.has('empty')).toBe(true);
		expect(API.has('nope')).toBe(false);
	});

	it('deletes one key and many keys', () => {
		API.setItem('a', '1');
		API.setItem('b', '2');
		API.setItem('c', '3');

		API.deleteItem('a');
		expect(API.has('a')).toBe(false);

		API.removeMany(['b', 'c']);
		expect(API.keys()).toEqual([]);
	});

	it('lists keys, reads everything and clears', () => {
		API.setItem('a', '1');
		API.setItem('b', '2');

		expect(API.keys().sort()).toEqual(['a', 'b']);
		expect(API.getAll()).toMatchObject({ a: '1', b: '2' });

		API.clear();
		expect(API.getAll()).toEqual({});
	});

	it('reports a failed write instead of throwing', () => {
		const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new Error('QuotaExceeded');
		});

		expect(API.setItem('k', 'v')).toBe(false);
		spy.mockRestore();
	});
});

describe('LocalStorageAPI.storageListener', () => {
	it('subscribes and unsubscribes', () => {
		const cb = vi.fn();
		const { removeListener } = LocalStorageAPI.storageListener(cb);

		window.dispatchEvent(new StorageEvent('storage', { key: 'a' }));
		expect(cb).toHaveBeenCalledTimes(1);

		removeListener();
		window.dispatchEvent(new StorageEvent('storage', { key: 'a' }));
		expect(cb).toHaveBeenCalledTimes(1);
	});
});

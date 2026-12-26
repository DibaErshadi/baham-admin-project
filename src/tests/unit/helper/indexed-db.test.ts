import { describe, expect, it, vi } from 'vitest';

import { IndexedDB } from '@/helper/indexed-db/indexed-db';

const quiet = () => new IndexedDB({ dbName: 'test', logStatus: false });

describe('IndexedDB support gate', () => {
	// Regression: `indexedDB.open` was called unconditionally, so importing and using the
	// wrapper on the server threw a ReferenceError instead of reporting "unsupported".
	it('reports unsupported outside a browser', () => {
		expect(IndexedDB.isSupported()).toBe(false);
	});

	it('opening resolves with an error rather than throwing', async () => {
		await expect(quiet().openDB([{ name: 'items' }])).resolves.toMatchObject({ error: true, data: null });
	});

	it('deleting resolves with an error rather than throwing', async () => {
		await expect(quiet().deleteDB()).resolves.toMatchObject({ error: true });
	});

	// Regression: `config.logStatus || true` could never be false.
	it('honours logStatus: false', () => {
		const spy = vi.spyOn(console, 'log').mockImplementation(() => {});

		quiet().openDB_sync([{ name: 'items' }]);
		expect(spy).not.toHaveBeenCalled();

		new IndexedDB({ dbName: 'test' }).openDB_sync([{ name: 'items' }]);
		expect(spy).toHaveBeenCalled();

		spy.mockRestore();
	});
});

describe('IndexedDB without a connection', () => {
	it('settles every promise instead of hanging', async () => {
		const db = quiet();

		const results = await Promise.all([
			db.getById('items', 1),
			db.getAll('items'),
			db.getAllByIndex('items', 'name', 'a'),
			db.put('items', { id: 1 }),
			db.putAll('items', [{ id: 1 }]),
			db.save('items', { id: 1 }),
			db.saveAll('items', [{ id: 1 }]),
			db.edit('items', { id: 1 }),
			db.deleteById('items', 1),
			db.deleteAll('items'),
			db.readCursorAll('items'),
			db.readCursorByIndex('items', 'name', 'a'),
		]);

		expect(results.every((result) => result.error)).toBe(true);
	});

	it('calls the error callback of the sync API without throwing', () => {
		const db = quiet();
		const onerror = vi.fn();

		expect(() => db.getById_sync('items', 1, { onerror })).not.toThrow();
		expect(onerror).toHaveBeenCalled();
	});
});

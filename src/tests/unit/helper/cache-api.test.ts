import { afterEach, describe, expect, it, vi } from 'vitest';

import { CacheAPI } from '@/helper/cache-api/cache-api';

type FakeCache = { addAll: ReturnType<typeof vi.fn>; put: ReturnType<typeof vi.fn> };

const installCaches = (overrides: Partial<CacheStorage> = {}, cache: Partial<FakeCache> = {}) => {
	const fakeCache: FakeCache = {
		addAll: vi.fn().mockResolvedValue(undefined),
		put: vi.fn().mockResolvedValue(undefined),
		...cache,
	};

	const storage = {
		open: vi.fn().mockResolvedValue(fakeCache),
		match: vi.fn().mockResolvedValue(undefined),
		keys: vi.fn().mockResolvedValue([]),
		delete: vi.fn().mockResolvedValue(true),
		has: vi.fn().mockResolvedValue(false),
		...overrides,
	} as unknown as CacheStorage;

	vi.stubGlobal('caches', storage);
	return { storage, cache: fakeCache };
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('CacheAPI without Cache Storage', () => {
	it('reports unsupported instead of throwing a ReferenceError', async () => {
		expect(CacheAPI.isSupported()).toBe(false);

		await expect(CacheAPI.addAll(['/a'])).resolves.toMatchObject({ success: false });
		await expect(CacheAPI.match('/a')).resolves.toMatchObject({ success: false });
		await expect(CacheAPI.put('/a', new Response(''))).resolves.toMatchObject({ success: false });
		await expect(CacheAPI.deleteVersion()).resolves.toMatchObject({ success: false });
		await expect(CacheAPI.deleteDeprecatedVersions([])).resolves.toMatchObject({ success: false });
	});
});

describe('CacheAPI.addAll', () => {
	it('opens the version and adds every url', async () => {
		const { storage, cache } = installCaches();

		const result = await CacheAPI.addAll(['/a', '/b'], 'v2');

		expect(storage.open).toHaveBeenCalledWith('v2');
		expect(cache.addAll).toHaveBeenCalledWith(['/a', '/b']);
		expect(result).toEqual({ success: true, res: { urls: ['/a', '/b'] } });
	});

	it('reports a failure', async () => {
		installCaches({}, { addAll: vi.fn().mockRejectedValue(new Error('boom')) });

		await expect(CacheAPI.addAll(['/a'])).resolves.toMatchObject({ success: false });
	});
});

describe('CacheAPI.match', () => {
	it('resolves a hit and reports a miss', async () => {
		const response = new Response('hit');
		installCaches({ match: vi.fn().mockResolvedValue(response) } as Partial<CacheStorage>);
		await expect(CacheAPI.match('/a')).resolves.toEqual({ success: true, res: response });

		installCaches();
		await expect(CacheAPI.match('/a')).resolves.toMatchObject({ success: false });
	});
});

describe('CacheAPI.put', () => {
	it('clones the response before storing it', async () => {
		const { cache } = installCaches();
		const response = new Response('body');

		await CacheAPI.put('/a', response);

		const stored = cache.put.mock.calls[0]?.[1] as Response;
		expect(stored).not.toBe(response);
		await expect(response.text()).resolves.toBe('body');
	});
});

describe('CacheAPI version cleanup', () => {
	it('deletes one version', async () => {
		const { storage } = installCaches();

		await expect(CacheAPI.deleteVersion('v1')).resolves.toMatchObject({ success: true });
		expect(storage.delete).toHaveBeenCalledWith('v1');
	});

	// Regression: the deletes were not awaited, so `deletedKeys` was always empty.
	it('awaits every deletion and reports what went', async () => {
		const { storage } = installCaches({
			keys: vi.fn().mockResolvedValue(['keep', 'old-1', 'old-2']),
		} as Partial<CacheStorage>);

		const result = await CacheAPI.deleteDeprecatedVersions(['keep']);

		expect(storage.delete).toHaveBeenCalledTimes(2);
		expect(result).toEqual({ success: true, res: { deletedKeys: ['old-1', 'old-2'] } });
	});

	it('omits a key the browser refused to delete', async () => {
		installCaches({
			keys: vi.fn().mockResolvedValue(['old']),
			delete: vi.fn().mockResolvedValue(false),
		} as Partial<CacheStorage>);

		await expect(CacheAPI.deleteDeprecatedVersions([])).resolves.toEqual({
			success: true,
			res: { deletedKeys: [] },
		});
	});

	it('reports a failure', async () => {
		installCaches({ keys: vi.fn().mockRejectedValue(new Error('boom')) } as Partial<CacheStorage>);

		await expect(CacheAPI.deleteDeprecatedVersions([])).resolves.toMatchObject({ success: false });
	});
});

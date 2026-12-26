/**
 * Shared implementation behind `LocalStorageAPI` and `SessionStorageAPI`.
 *
 * Both wrappers have identical semantics and differ only in the backing `Storage`, so the
 * contract lives here once. Every call is safe on the server: with no `window` the store is
 * `null` and reads answer "missing" instead of throwing.
 */

export type StorageMethod = 'simple' | 'json';

/** Distinguishes "key absent" from "value present but unparseable" — `getItem` returns `null` for both. */
export type StorageRead<T> = { status: 'ok'; value: T } | { status: 'missing' } | { status: 'invalid'; raw: string };

export const createWebStorage = (getStore: () => Storage | null) => {
	const store = () => {
		try {
			return getStore();
		} catch {
			// Reading `localStorage` throws outright when the browser blocks storage access.
			return null;
		}
	};

	const api = {
		isSupported: (): boolean => store() !== null,

		/** `false` when the write was rejected (no storage, quota exceeded, serialization failure). */
		setItem: (name: string = '', value: unknown, method?: StorageMethod): boolean => {
			const target = store();
			if (!name || !target) return false;

			try {
				target.setItem(name, method === 'json' ? JSON.stringify(value) : String(value));
				return true;
			} catch {
				return false;
			}
		},

		getItem: <T = string>(name: string = '', method?: StorageMethod): T | null => {
			const result = method === 'json' ? api.read<T>(name) : api.readRaw(name);
			return result.status === 'ok' ? (result.value as T) : null;
		},

		/** Raw string read, with the missing case separated from an empty string. */
		readRaw: (name: string = ''): StorageRead<string> => {
			const target = store();
			if (!name || !target) return { status: 'missing' };

			const item = target.getItem(name);
			return item === null ? { status: 'missing' } : { status: 'ok', value: item };
		},

		/** JSON read that reports a corrupt value instead of silently answering `null`. */
		read: <T>(name: string = ''): StorageRead<T> => {
			const raw = api.readRaw(name);
			if (raw.status !== 'ok') return raw as StorageRead<T>;

			try {
				return { status: 'ok', value: JSON.parse(raw.value) as T };
			} catch {
				return { status: 'invalid', raw: raw.value };
			}
		},

		has: (name: string = ''): boolean => api.readRaw(name).status === 'ok',

		deleteItem: (name: string = ''): void => {
			const target = store();
			if (!name || !target) return;

			try {
				target.removeItem(name);
			} catch {
				// A blocked store cannot be written to; there is nothing to report.
			}
		},

		/** Remove a known set of keys — the general form of any feature-specific "clear my data". */
		removeMany: (names: readonly string[] = []): void => names.forEach((name) => api.deleteItem(name)),

		keys: (): string[] => {
			const target = store();
			if (!target) return [];

			try {
				return Object.keys(target);
			} catch {
				return [];
			}
		},

		getAll: (): Record<string, string> => {
			const target = store();
			if (!target) return {};

			try {
				return { ...target } as Record<string, string>;
			} catch {
				return {};
			}
		},

		clear: (): void => {
			const target = store();
			if (!target) return;

			try {
				target.clear();
			} catch {
				// See `deleteItem`.
			}
		},
	};

	return api;
};

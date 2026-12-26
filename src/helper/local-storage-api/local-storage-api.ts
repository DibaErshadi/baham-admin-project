import type { StorageMethod, StorageRead } from '../storage/web-storage';
import { createWebStorage } from '../storage/web-storage';

const storage = createWebStorage(() => (typeof window === 'undefined' ? null : window.localStorage));

/**
 * `localStorage` wrapper — safe to call during SSR (every read answers "missing", every write
 * is a no-op). **Never store a credential here**: the session is an httpOnly cookie the
 * browser cannot read.
 */
export class LocalStorageAPI {
	static isSupported = storage.isSupported;

	static setItem = storage.setItem;

	static getItem = storage.getItem;

	/** JSON read that separates a missing key from a corrupt value. */
	static read = storage.read;

	static readRaw = storage.readRaw;

	static has = storage.has;

	static deleteItem = storage.deleteItem;

	static removeMany = storage.removeMany;

	static keys = storage.keys;

	static getAll = storage.getAll;

	static clear = storage.clear;

	/** Subscribe to cross-tab writes. Returns the unsubscribe handle; a no-op during SSR. */
	static storageListener = (addListenerCb: (e: StorageEvent) => unknown) => {
		if (typeof window === 'undefined') return { removeListener: () => {} };

		window.addEventListener('storage', addListenerCb);

		const removeListener = () => window.removeEventListener('storage', addListenerCb);

		return { removeListener };
	};
}

export type { StorageMethod, StorageRead };

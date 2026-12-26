import { createWebStorage } from '../storage/web-storage';

const storage = createWebStorage(() => (typeof window === 'undefined' ? null : window.sessionStorage));

/**
 * `sessionStorage` wrapper — same contract as `LocalStorageAPI`, scoped to the tab and safe
 * during SSR. **Never store a credential here.**
 */
export class SessionStorageAPI {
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
}

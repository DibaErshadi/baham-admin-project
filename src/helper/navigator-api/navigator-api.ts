// types
export type Contact = {
	name?: string[];
	tel?: string[];
	email?: string[];
	address?: unknown[];
	icon?: unknown[];
};

/** The Contact Picker API is not in the DOM lib; this is the slice used here. */
type ContactsManager = {
	select: (properties: (keyof Contact)[], options?: { multiple?: boolean }) => Promise<Contact[]>;
};

type NavigatorWithContacts = Navigator & { contacts?: ContactsManager };

const contactsManager = (): ContactsManager | null => {
	if (typeof navigator === 'undefined') return null;

	const manager = (navigator as NavigatorWithContacts).contacts;
	return typeof manager?.select === 'function' ? manager : null;
};

/**
 * کلاس NavigatorAPI برای توابع مختلف navigator
 */
export class NavigatorAPI {
	// ----------* check if contact picker supported *----------
	static canPickContacts(): boolean {
		return contactsManager() !== null;
	}

	// ----------* pick contacts *----------
	/** `null` for unsupported, denied, or a dismissed picker — the API does not distinguish them. */
	static async pickContacts(
		props: (keyof Contact)[] = ['name', 'tel', 'email'],
		options: { multiple?: boolean } = { multiple: true },
	): Promise<Contact[] | null> {
		const manager = contactsManager();
		if (!manager) return null;

		try {
			return await manager.select(props, options);
		} catch {
			return null;
		}
	}

	// ----------* online state *----------
	/** `true` during SSR: a server render cannot know, and "offline" is the wrong default for UI. */
	static isOnline(): boolean {
		return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
	}

	/** Subscribe to connectivity changes; returns the unsubscribe handle. */
	static onConnectionChange(cb: (online: boolean) => unknown): () => void {
		if (typeof window === 'undefined') return () => {};

		const online = () => cb(true);
		const offline = () => cb(false);

		window.addEventListener('online', online);
		window.addEventListener('offline', offline);

		return () => {
			window.removeEventListener('online', online);
			window.removeEventListener('offline', offline);
		};
	}

	/** Trigger the device's vibration motor. `false` when unsupported. */
	static vibrate(pattern: number | number[]): boolean {
		if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return false;

		try {
			return navigator.vibrate(pattern);
		} catch {
			return false;
		}
	}
}

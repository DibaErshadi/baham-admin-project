/** Permission plus the two non-permission outcomes callers have to tell apart. */
export type NotificationOutcome = NotificationPermission | 'unsupported' | 'error';

const isSupported = (): boolean => typeof window !== 'undefined' && 'Notification' in window;

export class NotificationAPI {
	/** `false` during SSR and in browsers without the Notifications API. */
	static isSupported = isSupported;

	//----------* RequestPermission *----------//
	/**
	 * `'unsupported'` when there is no Notifications API, `'error'` when the request itself
	 * failed, otherwise the browser's permission value.
	 */
	static requestPermission = (): Promise<NotificationOutcome> =>
		new Promise((resolve: (permission: NotificationOutcome) => void) => {
			// `typeof window === undefined` compared a string to `undefined` and was always false,
			// so this ran straight into a ReferenceError on the server.
			if (!isSupported()) return resolve('unsupported');

			if (Notification.permission === 'granted') return resolve('granted');

			try {
				Notification.requestPermission()
					.then((permission) => resolve(permission))
					.catch(() => resolve('error'));
			} catch {
				// Older Safari only exposes the callback form and throws on the promise one.
				resolve('error');
			}
		});

	//----------* Notif *----------//
	/** `null` when the notification could not be shown (unsupported, denied, or a failure). */
	static notif = (title: string, options?: NotificationOptions): Promise<Notification | null> =>
		new Promise((resolve: (Notification: Notification | null) => void) => {
			if (!isSupported()) return resolve(null);

			this.requestPermission().then((permission) => {
				if (permission !== 'granted') return resolve(null);

				try {
					resolve(new Notification(title, options));
				} catch {
					resolve(null);
				}
			});
		});
}

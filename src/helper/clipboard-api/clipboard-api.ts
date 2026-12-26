const isBrowser = (): boolean => typeof navigator !== 'undefined' && typeof document !== 'undefined';

export class ClipboardApi {
	/** `false` during SSR. In a browser the legacy `execCommand` path is still attempted. */
	static isSupported = isBrowser;

	//----------* Copy *----------//
	/** `false` when the copy did not happen — including the legacy path being rejected. */
	static writeText = (text: string): Promise<boolean> =>
		new Promise((resolve: (result: boolean) => void) => {
			if (!isBrowser()) return resolve(false);

			try {
				if (navigator.clipboard?.writeText) {
					navigator.clipboard
						.writeText(text)
						.then(() => resolve(true))
						.catch(() => resolve(this._legacyCopy(text)));

					return;
				}

				resolve(this._legacyCopy(text));
			} catch {
				resolve(false);
			}
		});

	//----------* Read *----------//
	/** `null` when the clipboard cannot be read (unsupported or permission denied). */
	static readText = (): Promise<string | null> =>
		new Promise((resolve: (result: string | null) => void) => {
			if (!isBrowser() || !navigator.clipboard?.readText) return resolve(null);

			navigator.clipboard
				.readText()
				.then((value) => resolve(value))
				.catch(() => resolve(null));
		});

	/** `document.execCommand` fallback; its boolean result used to be ignored. */
	private static _legacyCopy = (text: string): boolean => {
		const textField = document.createElement('textarea');

		try {
			textField.value = text;
			textField.setAttribute('readonly', '');
			textField.className = 'opacity-0';
			document.body.appendChild(textField);
			textField.select();

			return document.execCommand('copy');
		} catch {
			return false;
		} finally {
			textField.remove();
		}
	};
}

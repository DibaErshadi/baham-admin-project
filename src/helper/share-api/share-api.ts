const isSupported = (): boolean => typeof navigator !== 'undefined' && typeof navigator.share === 'function';

export class ShareAPI {
	/** `false` during SSR and wherever the Web Share API is missing. */
	static isSupported = isSupported;

	//----------* CanShare *----------//
	static canShare = (data?: ShareData): boolean => {
		try {
			if (typeof navigator === 'undefined' || !navigator.canShare || !data) return false;
			return navigator.canShare(data);
		} catch {
			return false;
		}
	};

	//----------* Share *----------//
	/**
	 * `false` for unsupported, un-shareable data, a failure, or a dismissed share sheet —
	 * the browser does not distinguish a cancel from an error.
	 */
	static share = (data?: ShareData): Promise<boolean> =>
		new Promise((resolve: (result: boolean) => void) => {
			try {
				// The old code called `navigator.share` right after resolving `false`, which threw
				// when the API was missing.
				if (!isSupported() || !this.canShare(data)) return resolve(false);

				navigator
					.share(data)
					.then(() => resolve(true))
					.catch(() => resolve(false));
			} catch {
				resolve(false);
			}
		});
}

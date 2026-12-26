type ReadAs = 'binaryString' | 'text' | 'dataURL' | 'base64';

const isBrowser = (): boolean => typeof window !== 'undefined' && typeof document !== 'undefined';

export class FileAPI {
	/** `false` during SSR. */
	static isSupported = isBrowser;

	//----------* Create File *----------//
	static CreateFile = class CreateFile {
		file: File;

		constructor(data: (BlobPart | string)[], filename: string, options?: FilePropertyBag | undefined) {
			this.file = new File(data, filename, options);
		}

		readFile = async (readAs?: ReadAs) => await FileAPI._readFile(this.file, readAs);
		download = (filename?: string) => FileAPI._downloadFile(this.file, filename);
		showInNewTab = () => FileAPI._showFileInNewTab(this.file);
		getUrl = () => FileAPI._getFileUrl(this.file);
	};

	//----------* Read File *----------//
	/**
	 * Always settles: `''` for a read error, an unknown `readAs`, or a missing `FileReader`.
	 * Previously a failed read left the promise pending forever.
	 */
	static _readFile = (file: Blob, readAs: ReadAs = 'dataURL'): Promise<string> =>
		new Promise((resolve: (result: string) => void) => {
			if (typeof FileReader === 'undefined' || !file) return resolve('');

			try {
				const reader = new FileReader();

				reader.onload = () => {
					const result = (reader.result || '').toString();
					if (readAs === 'base64') return resolve(this._trimDataUlrToBase64(result));
					else return resolve(result);
				};
				reader.onerror = () => resolve('');
				reader.onabort = () => resolve('');

				if (readAs === 'binaryString') reader.readAsBinaryString(file);
				else if (readAs === 'text') reader.readAsText(file);
				else if (readAs === 'dataURL' || readAs === 'base64') reader.readAsDataURL(file);
				else resolve('');
			} catch {
				resolve('');
			}
		});

	//----------* File Url *----------//
	static _getFileUrl = (file: Blob) => URL.createObjectURL(file);
	static _destroyFileUrl = (url: string) => URL.revokeObjectURL(url);

	//----------* File Trim *----------//
	/** Strips any `data:<mime>;base64,` prefix, including compound types such as `image/svg+xml`. */
	static _trimDataUlrToBase64 = (dataUrl: string) => dataUrl?.replace(/^data:[^;,]*;base64,/, '') || '';

	static _trimBase64ToDataUrl = (base64: string, contentType: string) =>
		`data:${contentType || ''};base64,${base64 || ''}`;

	//----------* Show File In New Tab *----------//
	/**
	 * Returns the object URL and a `revoke` handle. Revoking in the same tick — as this used to —
	 * cancels the navigation before the browser has read the blob, so the URL is released on a
	 * timer instead; call `revoke()` earlier if you know the browser is done with it.
	 */
	static _showFileInNewTab = (file: Blob) => {
		if (!isBrowser()) return { url: '', revoke: () => {} };

		const url = this._getFileUrl(file);
		const link = document.createElement('a');
		link.setAttribute('target', '_blank');
		link.setAttribute('rel', 'noopener');
		link.href = url;
		link.click();

		return { url, revoke: this._scheduleRevoke(url) };
	};

	//----------* Download File *----------//
	/** Same contract as {@link FileAPI._showFileInNewTab}: revoke once the download has started. */
	static _downloadFile = (file: Blob & { name?: string }, filename?: string) => {
		if (!isBrowser()) return { url: '', revoke: () => {} };

		const url = this._getFileUrl(file);
		const link = document.createElement('a');
		link.setAttribute('target', '_blank');
		link.setAttribute('rel', 'noopener');
		link.href = url;
		link.download = filename || file?.name || 'file';
		link.click();

		return { url, revoke: this._scheduleRevoke(url) };
	};

	/** Releases the object URL after the browser has had time to read it; revoking twice is a no-op. */
	private static _scheduleRevoke = (url: string, delayMs: number = 60_000) => {
		const timer = setTimeout(() => this._destroyFileUrl(url), delayMs);

		return () => {
			clearTimeout(timer);
			this._destroyFileUrl(url);
		};
	};
}

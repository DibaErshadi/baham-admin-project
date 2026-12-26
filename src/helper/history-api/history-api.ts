const isSupported = (): boolean => typeof history !== 'undefined';

export class HistoryAPI {
	/** `false` during SSR. */
	static isSupported = isSupported;

	//----------* PushState *----------//
	static pushState = <T = unknown>(data: T, url?: string, scrollRestoration?: ScrollRestoration) => {
		if (!isSupported()) return;

		const defaultScrollRestoration = history.scrollRestoration;

		if (scrollRestoration) history.scrollRestoration = scrollRestoration;

		history.pushState(data, '', url);

		if (scrollRestoration && defaultScrollRestoration && scrollRestoration !== defaultScrollRestoration)
			history.scrollRestoration = defaultScrollRestoration;
	};

	//----------* ReplaceState *----------//
	static replaceState = <T = unknown>(data: T, url?: string) => {
		if (!isSupported()) return;

		history.replaceState(data, '', url);
	};

	//----------* GetStateData *----------//
	/** `null` during SSR; otherwise whatever was pushed (which may itself be `null`). */
	static getStateData = <T = unknown>(): T | null => (isSupported() ? (history.state as T) : null);

	//----------* Back / Forward *----------//
	static back = () => {
		if (!isSupported()) return;

		try {
			history.back();
		} catch {
			// Nothing to go back to; the browser is the source of truth here.
		}
	};

	static forward = () => {
		if (!isSupported()) return;

		try {
			history.forward();
		} catch {
			// See `back`.
		}
	};

	/** Entries in this session's history. `0` during SSR. (`length` is reserved on a class.) */
	static getLength = (): number => (isSupported() ? history.length : 0);

	// push state for prevent default back
	// 1 => history.pushState(null, '', location.href);
	// 2=> history.back()
}

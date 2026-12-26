export type OperatingSystem = 'MacOS' | 'IOS' | 'Windows' | 'Android' | 'Linux';

/** `navigator.userAgentData` is not in the DOM lib yet. */
type NavigatorWithUAData = Navigator & { userAgentData?: { platform?: string } };

// Node ships a minimal `navigator` global, so `navigator` alone does not mean "browser".
const isSupported = (): boolean => typeof window !== 'undefined' && typeof navigator !== 'undefined';

export class userAgentAPI {
	/** `false` during SSR. */
	static isSupported = isSupported;

	//----------* Get OS *----------//
	/** `null` during SSR or when the platform cannot be identified. */
	static getOS = (): OperatingSystem | null => {
		// `typeof window === undefined` compared a string to `undefined` and never matched.
		if (!isSupported()) return null;

		const userAgent = navigator.userAgent || '';
		const platform = (navigator as NavigatorWithUAData).userAgentData?.platform || navigator.platform || '';

		const macosPlatforms = ['Macintosh', 'MacIntel', 'MacPPC', 'Mac68K', 'macOS'];
		const windowsPlatforms = ['Win32', 'Win64', 'Windows', 'WinCE'];
		const iosPlatforms = ['iPhone', 'iPad', 'iPod'];

		let result: OperatingSystem | null = null;

		if (macosPlatforms.indexOf(platform) !== -1) result = 'MacOS';
		else if (iosPlatforms.indexOf(platform) !== -1) result = 'IOS';
		else if (windowsPlatforms.indexOf(platform) !== -1) result = 'Windows';
		else if (/Android/.test(userAgent)) result = 'Android';
		else if (/Linux/.test(platform)) result = 'Linux';

		return result;
	};

	/** `true` for a phone or tablet UA; `false` during SSR. */
	static isMobile = (): boolean => {
		if (!isSupported()) return false;

		return /Android|iPhone|iPad|iPod|Windows Phone|webOS|BlackBerry|Opera Mini|IEMobile/i.test(
			navigator.userAgent || '',
		);
	};

	/** `true` when the page runs as an installed PWA. */
	static isStandalone = (): boolean => {
		if (typeof window === 'undefined') return false;

		const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
		return iosStandalone || window.matchMedia?.('(display-mode: standalone)').matches === true;
	};

	/** Preferred UI language, e.g. `fa-IR`. `''` during SSR. */
	static getLanguage = (): string => (isSupported() ? navigator.language || '' : '');

	/** Raw user-agent string; `''` during SSR. */
	static getUserAgent = (): string => (isSupported() ? navigator.userAgent || '' : '');
}

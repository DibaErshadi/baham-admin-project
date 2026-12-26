import type { CreateStoreApi } from '../../create-store';
import type { InitState, OS } from './index';

const detectPlatform = (): OS => {
	if (typeof window === 'undefined' || !('navigator' in window)) return 'Unknown';

	const userAgent = navigator.userAgent || '';
	const platform =
		(navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
		navigator.platform ||
		'';

	if (/iPhone|iPad|iPod/.test(userAgent)) return 'iOS';
	if (/iPad/.test(platform)) return 'iOS';
	if (platform === 'MacIntel' && navigator.maxTouchPoints > 1) return 'iOS';
	if (/Android/.test(userAgent)) return 'Android';
	if (/Win32|Win64|Windows|WinCE/.test(platform)) return 'Windows';
	if (/Macintosh|MacIntel|MacPPC|Mac68K/.test(platform)) return 'MacOS';
	if (/Linux/.test(platform) && !/Android/.test(userAgent)) return 'Linux';

	return 'Unknown';
};

const detectPWA = (): { isPWA: boolean; isStandalone: boolean } => {
	if (typeof window === 'undefined') return { isPWA: false, isStandalone: false };

	const nav = window.navigator as Navigator & { standalone?: boolean };

	const isStandalone =
		window.matchMedia('(display-mode: standalone)').matches ||
		nav.standalone === true ||
		document.referrer.includes('android-app://');

	const isPWA =
		isStandalone ||
		window.matchMedia('(display-mode: minimal-ui)').matches ||
		window.matchMedia('(display-mode: fullscreen)').matches ||
		window.matchMedia('(display-mode: window-controls-overlay)').matches;

	return { isPWA, isStandalone };
};

let isInitialized = false;

export const createActions = (api: CreateStoreApi<InitState>) => {
	const { changeScope } = api;

	const initialize = () => {
		if (isInitialized || typeof window === 'undefined') return;
		isInitialized = true;

		const os = detectPlatform();
		const { isPWA, isStandalone } = detectPWA();

		changeScope.state({
			os,
			isWindows: os === 'Windows',
			isMacOS: os === 'MacOS',
			isLinux: os === 'Linux',
			isAndroid: os === 'Android',
			isIOS: os === 'iOS',
			isMobile: os === 'Android' || os === 'iOS',
			isDesktop: os === 'Windows' || os === 'MacOS' || os === 'Linux',
			isPWA,
			isStandalone,
		});
	};

	return { initialize };
};

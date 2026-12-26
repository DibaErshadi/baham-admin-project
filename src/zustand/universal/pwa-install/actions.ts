import type { CreateStoreApi } from '../../create-store';
import type { BeforeInstallPromptEvent, InitState } from './index';

let isInitialized = false;
let removeListeners: (() => void) | null = null;
// Kept outside Zustand state so `initState` and store data stay strictly plain JSON.
let deferredPrompt: BeforeInstallPromptEvent | null = null;

export const createActions = (api: CreateStoreApi<InitState>) => {
	const { changeScope } = api;

	const setPromptEvent = (event: BeforeInstallPromptEvent | null) => {
		deferredPrompt = event;
		changeScope.state({
			status: event ? 'available' : 'idle',
			canInstall: !!event,
		});
	};

	const install = async () => {
		if (!deferredPrompt) return;

		try {
			await deferredPrompt.prompt();
			const result = await deferredPrompt.userChoice;
			deferredPrompt = null;

			changeScope.state({
				status: result.outcome === 'accepted' ? 'installed' : 'dismissed',
				isInstalled: result.outcome === 'accepted',
				canInstall: false,
			});
		} catch (error) {
			console.error('PWA install error:', error);
			changeScope.state({ status: 'dismissed' });
		}
	};

	const dismiss = () => {
		deferredPrompt = null;
		changeScope.state({
			status: 'dismissed',
			canInstall: false,
		});
	};

	const initialize = () => {
		if (isInitialized || typeof window === 'undefined') return;
		isInitialized = true;

		const handleBeforeInstallPrompt = (e: Event) => {
			e.preventDefault();
			setPromptEvent(e as BeforeInstallPromptEvent);
		};

		const handleAppInstalled = () => {
			deferredPrompt = null;
			changeScope.state({
				status: 'installed',
				isInstalled: true,
				canInstall: false,
			});
		};

		window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
		window.addEventListener('appinstalled', handleAppInstalled);

		const nav = window.navigator as Navigator & { standalone?: boolean };
		const isStandalone = window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;

		if (isStandalone) {
			changeScope.state({ status: 'installed', isInstalled: true });
		}

		removeListeners = () => {
			window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
			window.removeEventListener('appinstalled', handleAppInstalled);
		};
	};

	const destroy = () => {
		removeListeners?.();
		removeListeners = null;
		deferredPrompt = null;
		isInitialized = false;
	};

	return { initialize, destroy, setPromptEvent, install, dismiss };
};

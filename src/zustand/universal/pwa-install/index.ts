import { createStore } from '../../create-store';
import { createActions } from './actions';

export type PWAInstallStatus = 'idle' | 'available' | 'installed' | 'dismissed';

export type BeforeInstallPromptEvent = Event & {
	prompt(): Promise<void>;
	userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
};

export type InitState = {
	status: PWAInstallStatus;
	canInstall: boolean;
	isInstalled: boolean;
};

export const initState: InitState = {
	status: 'idle',
	canInstall: false,
	isInstalled: false,
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions);

export type Store = ReturnType<typeof getState>;

import { createStore } from '../../create-store';
import { createActions } from './actions';

export type OS = 'Windows' | 'MacOS' | 'Linux' | 'Android' | 'iOS' | 'Unknown';

export type InitState = {
	os: OS;
	isWindows: boolean;
	isMacOS: boolean;
	isLinux: boolean;
	isAndroid: boolean;
	isIOS: boolean;
	isMobile: boolean;
	isDesktop: boolean;
	isPWA: boolean;
	isStandalone: boolean;
};

export const initState: InitState = {
	os: 'Unknown',
	isWindows: false,
	isMacOS: false,
	isLinux: false,
	isAndroid: false,
	isIOS: false,
	isMobile: false,
	isDesktop: false,
	isPWA: false,
	isStandalone: false,
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions);

export type Store = ReturnType<typeof getState>;

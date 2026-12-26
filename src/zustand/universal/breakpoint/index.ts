import { createStore } from '../../create-store';
import { createActions } from './actions';

export type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export type InitState = {
	breakpoint: Breakpoint;
	isMobile: boolean;
	isTablet: boolean;
	isDesktop: boolean;
};

export const initState: InitState = {
	breakpoint: 'lg',
	isMobile: false,
	isTablet: false,
	isDesktop: true,
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions);

export type Store = ReturnType<typeof getState>;

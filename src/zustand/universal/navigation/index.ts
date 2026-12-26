import { createStore } from '../../create-store';
import { createActions } from './actions';

export type InitState = {
	isNavigating: boolean;
};

export const initState: InitState = {
	isNavigating: false,
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions);

export type Store = ReturnType<typeof getState>;

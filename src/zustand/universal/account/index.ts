import type { API } from '@/services';

import { createStore } from '../../create-store';
import { createActions } from './actions';

export type InitState = {
	userLoginInfo: API.Auth.Type.LoginDTO | null | undefined;
};

export const initState: InitState = {
	userLoginInfo: undefined,
};

export const { useStore, getState, reset, actions, changeScope } = createStore(initState, createActions, {
	devtools: { name: 'universal_account' },
});

export type Store = ReturnType<typeof getState>;

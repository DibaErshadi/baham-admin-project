import type { CreateStoreApi } from '../../create-store';
import type { InitState } from './index';

export const createActions = (api: CreateStoreApi<InitState>) => {
	const { get, set } = api;

	// Both guards keep a redundant `set` (every mounted link reports its own status) from
	// notifying subscribers on a value that did not change.
	const start = () => {
		if (!get().isNavigating) set({ isNavigating: true });
	};

	const complete = () => {
		if (get().isNavigating) set({ isNavigating: false });
	};

	return { start, complete };
};

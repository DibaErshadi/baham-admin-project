import { createStore } from '../../create-store';
import { createActions } from './actions';

export type InitState = {
	subMenuActiveRoutes: { [key: string]: boolean };
	collapseSideNav: boolean;
	collapseMobileNav: boolean;
	showLogoutModal: boolean;
};

export const initState: InitState = {
	subMenuActiveRoutes: {},
	collapseMobileNav: true,
	collapseSideNav: false,
	showLogoutModal: false,
};

// Reference `persist` store: only the two deliberate layout preferences survive a reload.
// `collapseMobileNav` and `showLogoutModal` are transient — persisting the latter would reopen the
// logout modal on every load. `DashboardTemplate` calls `hydrate()` from an effect.
export const { useStore, getState, reset, actions, changeScope, hydrate } = createStore(initState, createActions, {
	persist: { name: 'template_dashboard', keys: ['collapseSideNav', 'subMenuActiveRoutes'] },
});

export type Store = ReturnType<typeof getState>;

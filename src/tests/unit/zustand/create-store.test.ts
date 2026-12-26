import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createStore } from '@/zustand/create-store';

type State = {
	count: number;
	user: { name: string; age: number };
	settings: { theme: { mode: string }; lang: string };
	tags: string[];
};

const initState: State = {
	count: 0,
	user: { name: 'علی', age: 30 },
	settings: { theme: { mode: 'light' }, lang: 'fa' },
	tags: [],
};

const makeStore = () =>
	createStore(initState, (api) => ({
		increment: () => api.setState((prev) => ({ count: prev.count + 1 })),
	}));

describe('createStore', () => {
	it('exposes the initial state via getState()', () => {
		const store = makeStore();
		expect(store.getState()).toEqual(initState);
	});

	it('deep-clones the init template so two stores never share nested references', () => {
		const a = makeStore();
		const b = makeStore();
		expect(a.getState().user).not.toBe(b.getState().user);
		expect(a.initState).not.toBe(b.initState);
		// Mutating one store's nested object must not bleed into another or into the template.
		a.changeScope.user({ name: 'تغییر' });
		expect(b.getState().user.name).toBe('علی');
		expect(a.initState.user.name).toBe('علی');
	});

	it('setState shallow-merges a partial at the root', () => {
		const store = makeStore();
		store.setState({ count: 5 });
		expect(store.getState().count).toBe(5);
		expect(store.getState().user).toEqual(initState.user);
	});

	it('setState accepts a functional updater', () => {
		const store = makeStore();
		store.setState((prev: State) => ({ count: prev.count + 10 }));
		expect(store.getState().count).toBe(10);
	});

	it('reset() restores the original init template after mutations', () => {
		const store = makeStore();
		store.setState({ count: 99 });
		store.changeScope.user({ name: 'دیگر' });
		store.reset();
		expect(store.getState()).toEqual(initState);
	});

	it('changeScope.state patches the root', () => {
		const store = makeStore();
		store.changeScope.state({ count: 7 });
		expect(store.getState().count).toBe(7);
	});

	it('changeScope.<leaf> merges into a flat nested object, preserving siblings', () => {
		const store = makeStore();
		store.changeScope.user({ name: 'مریم' });
		expect(store.getState().user).toEqual({ name: 'مریم', age: 30 });
	});

	it('changeScope recurses into deeply nested objects', () => {
		const store = makeStore();
		store.changeScope.settings.theme({ mode: 'dark' });
		expect(store.getState().settings).toEqual({ theme: { mode: 'dark' }, lang: 'fa' });

		store.changeScope.settings({ lang: 'en' });
		expect(store.getState().settings).toEqual({ theme: { mode: 'dark' }, lang: 'en' });
	});

	it('exposes actions created from the api', () => {
		const store = makeStore();
		store.actions.increment();
		store.actions.increment();
		expect(store.getState().count).toBe(2);
	});

	it('notifies subscribers on change', () => {
		const store = makeStore();
		let seen = 0;
		const unsubscribe = store.subscribe((s) => (seen = s.count));
		store.setState({ count: 3 });
		expect(seen).toBe(3);
		unsubscribe();
	});
});

describe('createStore — server-render write guard', () => {
	afterEach(() => vi.unstubAllEnvs());

	/**
	 * Stores are module singletons, so a write during a server render is shared by every concurrent
	 * request. The guard is development-only, and the suite runs in a `node` env with no `window`, which
	 * is exactly the shape a server render has.
	 */
	it('throws on setState, reset and changeScope during a development server render', () => {
		const store = createStore({ panel: { show: false } });
		vi.stubEnv('NODE_ENV', 'development');

		expect(() => store.setState({ panel: { show: true } })).toThrow(/server render/);
		expect(() => store.reset()).toThrow(/server render/);
		expect(() => store.changeScope.panel({ show: true })).toThrow(/server render/);
	});

	it('stays out of the way outside development', () => {
		const store = createStore({ panel: { show: false } });
		vi.stubEnv('NODE_ENV', 'production');

		expect(() => store.setState({ panel: { show: true } })).not.toThrow();
		expect(store.getState().panel.show).toBe(true);
	});

	it('never blocks a read', () => {
		const store = createStore({ panel: { show: false } });
		vi.stubEnv('NODE_ENV', 'development');

		expect(store.getState().panel.show).toBe(false);
	});
});

/**
 * The hydration-mismatch contract. A persisted store that read storage while it was being created
 * would give the browser a first render the server (which has no storage) could not have produced.
 */
describe('createStore — persist', () => {
	type Ui = { collapseSideNav: boolean; showLogoutModal: boolean };

	const uiInit: Ui = { collapseSideNav: false, showLogoutModal: false };

	const NAME = 'test_ui';

	const makePersisted = () => createStore(uiInit, undefined, { persist: { name: NAME, keys: ['collapseSideNav'] } });

	const readStorage = () => JSON.parse(localStorage.getItem(NAME) ?? '{}') as { state?: Partial<Ui> };

	beforeEach(() => localStorage.clear());

	it('writes only the whitelisted keys to storage', () => {
		const store = makePersisted();
		store.setState({ collapseSideNav: true, showLogoutModal: true });

		expect(readStorage().state).toEqual({ collapseSideNav: true });
	});

	it('does not read storage while the store is created', () => {
		localStorage.setItem(NAME, JSON.stringify({ state: { collapseSideNav: true }, version: 0 }));

		expect(makePersisted().getState().collapseSideNav).toBe(false);
	});

	it('hydrate() applies the stored snapshot', async () => {
		localStorage.setItem(NAME, JSON.stringify({ state: { collapseSideNav: true }, version: 0 }));
		const store = makePersisted();
		await store.hydrate();

		expect(store.getState().collapseSideNav).toBe(true);
	});

	it('hydrate() never restores a key outside the whitelist', async () => {
		localStorage.setItem(NAME, JSON.stringify({ state: { showLogoutModal: true }, version: 0 }));
		const store = makePersisted();
		await store.hydrate();

		expect(store.getState().showLogoutModal).toBe(false);
	});

	it('reset() clears the persisted snapshot back to the template', () => {
		const store = makePersisted();
		store.setState({ collapseSideNav: true });
		store.reset();

		expect(readStorage().state).toEqual({ collapseSideNav: false });
	});

	it('hydrate() is a no-op for a store created without persist', async () => {
		const store = createStore(uiInit);

		await expect(store.hydrate()).resolves.toBeUndefined();
	});
});

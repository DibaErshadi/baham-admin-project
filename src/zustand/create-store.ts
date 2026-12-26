import { create, type StateCreator } from 'zustand';
import { createJSONStorage, type DevtoolsOptions, devtools, type PersistOptions, persist } from 'zustand/middleware';

/** Plain JSON-serializable data only (no functions, class instances, Dates, or circular refs). */
type Payload = Record<string, unknown>;

/** Plain data or a factory that returns a fresh plain-data snapshot (recommended for reset safety). */
export type InitStateInput<T extends Payload> = T | (() => T);

export type CreateStorePersistOptions<T extends Payload> = Omit<PersistOptions<T>, 'partialize' | 'merge'> & {
	name: string;
	/**
	 * Root keys allowed into storage; omit to persist everything. Transient UI must stay out — a
	 * persisted `showLogoutModal: true` reopens the modal on every reload.
	 */
	keys?: (keyof T)[];
};

export type CreateStoreOptions<T extends Payload = Payload> = {
	/** Extra middleware after optional `persist` / before `devtools`. */
	middleware?: (creator: StateCreator<T, [], [], T>) => StateCreator<T, [never, unknown][], [], T>;
	/** Persist to storage. Hydration is deferred to `hydrate()` — see `withPersist`. */
	persist?: CreateStorePersistOptions<T>;
	/** Shorthand: Redux DevTools in development */
	devtools?: boolean | DevtoolsOptions;
};

const pathCache = new Map<string, string[]>();

const splitPath = (path: string): string[] => {
	if (!path) return [];
	if (!pathCache.has(path)) {
		pathCache.set(path, path.split('.'));
	}
	return pathCache.get(path)!;
};

const cloneInitState = <T>(state: T): T => {
	try {
		if (typeof structuredClone === 'function') {
			return structuredClone(state);
		}
	} catch {
		// Non-cloneable values fall back to JSON (plain data only).
	}

	return JSON.parse(JSON.stringify(state)) as T;
};

const resolveInitState = <T extends Payload>(input: InitStateInput<T>): T => {
	const raw = typeof input === 'function' ? (input as () => T)() : input;
	return cloneInitState(raw);
};

const mergeScope = <T extends Payload>(state: T, payload: Partial<T> | undefined, scope: string = ''): T => {
	if (!payload) return state;
	if (!scope) return { ...state, ...payload };

	const path = splitPath(scope);
	const [current, ...rest] = path;
	const key = current as keyof T;
	const nested = state[key] as Payload;

	return {
		...state,
		[key]: mergeScope(nested || {}, payload as Partial<Payload>, rest.join('.')),
	} as T;
};

const hasNestedObjectChild = (value: Payload): boolean =>
	Object.values(value).some((v) => v !== null && typeof v === 'object' && !Array.isArray(v));

export type ScopeUpdater<T extends Payload> = ((patch: Partial<T>) => void) & ChangeScopeFromInitState<T>;

export type ChangeScopeFromInitState<T extends Payload> = {
	state: (patch: Partial<T>) => void;
} & {
	[K in keyof T]: T[K] extends Payload
		? HasNestedObjectChild<T[K]> extends true
			? ScopeUpdater<T[K]>
			: (patch: Partial<T[K]>) => void
		: never;
};

type HasNestedObjectChild<V extends Payload> = {
	[K in keyof V]: V[K] extends Payload
		? V[K] extends unknown[]
			? false
			: V[K] extends Record<string, unknown>
				? true
				: false
		: false;
}[keyof V] extends false
	? false
	: true;

export type StoreHelpers<T extends Payload> = {
	/** Immutable initial template (deep-cloned once at store creation) */
	initState: T;
	/** Merge partial data at the root — not the raw Zustand `setState` */
	setState: (updater: Partial<T> | ((prev: T) => Partial<T>)) => void;
	reset: () => void;
};

export type CreateStoreApi<T extends Payload> = StoreHelpers<T> & {
	get: () => T;
	set: (partial: Partial<T>) => void;
	changeScope: ChangeScopeFromInitState<T>;
};

const buildChangeScope = <T extends Payload>(
	template: T,
	apply: (path: string, patch: Partial<unknown>) => void,
): ChangeScopeFromInitState<T> => {
	const build = (scopeTemplate: Payload, pathPrefix: string): Payload => {
		const scope: Payload = {};

		if (!pathPrefix) {
			scope.state = (patch: Partial<T>) => apply('', patch);
		}

		for (const key of Object.keys(scopeTemplate)) {
			const path = pathPrefix ? `${pathPrefix}.${key}` : key;
			const value = scopeTemplate[key];

			if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
				const updater = (patch: Partial<unknown>) => apply(path, patch);

				if (hasNestedObjectChild(value as Payload)) {
					scope[key] = Object.assign(updater, build(value as Payload, path));
				} else {
					scope[key] = updater;
				}
			}
		}

		return scope;
	};

	return build(template, '') as ChangeScopeFromInitState<T>;
};

/** Wrap store creator with Redux DevTools (Zustand standard middleware) */
export const withDevtools = <State extends Payload>(
	creator: StateCreator<State, [], [], State>,
	name: string,
	options?: Omit<DevtoolsOptions, 'name'>,
): StateCreator<State, [], [], State> =>
	devtools(creator, {
		name,
		enabled: process.env.NODE_ENV === 'development',
		...options,
	}) as unknown as StateCreator<State, [], [], State>;

/**
 * Persist helper when composing custom middleware chains (state is already data-only).
 *
 * `skipHydration` defaults to `true`: reading storage while the store is being created makes the
 * first client render disagree with the server HTML (React hydration mismatch — the server has no
 * `localStorage`, so it always renders the template). The stored snapshot is applied instead by
 * `hydrate()` from a client effect, which costs one frame of the default value.
 */
export const withPersist = <T extends Payload>(
	creator: StateCreator<T, [], [], T>,
	options: CreateStorePersistOptions<T>,
): StateCreator<T, [], [], T> => {
	const { keys, ...persistOptions } = options;

	return persist(creator, {
		// Same storage Zustand would pick, resolved off `globalThis` instead of `window`: identical in a
		// browser, but reachable from the Node test env so the persist path is actually covered.
		// `createJSONStorage` treats a throw as "no storage" and downgrades the store to a no-op.
		storage: createJSONStorage<T>(() => {
			if (!globalThis.localStorage) throw new Error('createStore: no Web Storage in this environment');
			return globalThis.localStorage;
		}),
		skipHydration: true,
		...persistOptions,
		partialize: (state) => (keys ? (Object.fromEntries(keys.map((key) => [key, state[key]])) as T) : state),
		merge: (persisted, current) => {
			if (!persisted || typeof persisted !== 'object') return current;

			const incoming = persisted as Partial<T>;
			// The whitelist gates reads as well as writes: a snapshot written before `keys` was narrowed
			// would otherwise resurrect fields the store has stopped persisting.
			const allowed = keys
				? (Object.fromEntries(keys.filter((key) => key in incoming).map((key) => [key, incoming[key]])) as Partial<T>)
				: incoming;

			return { ...current, ...allowed };
		},
	}) as unknown as StateCreator<T, [], [], T>;
};

const composeMiddleware = <T extends Payload>(
	creator: StateCreator<T, [], [], T>,
	options?: CreateStoreOptions<T>,
): StateCreator<T, [never, unknown][], [], T> => {
	let next: StateCreator<T, [], [], T> = creator;

	if (options?.persist) {
		next = withPersist(next, options.persist);
	}

	if (options?.middleware) {
		next = options.middleware(next) as StateCreator<T, [], [], T>;
	}

	if (options?.devtools) {
		const devtoolsOptions = typeof options.devtools === 'object' ? options.devtools : {};
		const name = devtoolsOptions.name ?? options.persist?.name ?? 'store';
		next = withDevtools(next, name, devtoolsOptions);
	}

	return next as StateCreator<T, [never, unknown][], [], T>;
};

/**
 * Stores are module singletons, so a write during a server render is shared by every concurrent
 * request — one user's modal flag or filter leaking into another's HTML. Nothing in the type system
 * prevents it (`AccountSeed` only avoids it by using `useLayoutEffect`), so it is checked at runtime in
 * development. Reads are fine: only a write crosses requests.
 *
 * Gated on `development` specifically, not on `!production`: the store tests run in a `node` environment
 * where `window` is legitimately absent, and they are not server renders.
 */
const assertClientWrite = (operation: string): void => {
	if (process.env.NODE_ENV !== 'development') return;
	if (typeof window !== 'undefined') return;
	throw new Error(
		`createStore: ${operation}() was called during a server render. Stores are module singletons, so the ` +
			'write would be shared across concurrent requests. Move it into an effect (see `AccountSeed`), or ' +
			'pass the value down as a prop.',
	);
};

export const createStore = <T extends Payload, A extends Payload = Record<string, never>>(
	initStateInput: InitStateInput<T>,
	createActions?: (api: CreateStoreApi<T>) => A,
	options?: CreateStoreOptions<T>,
) => {
	const initState = resolveInitState(initStateInput);
	const getInitTemplate = () => resolveInitState(initStateInput);

	let actionsRef = {} as A;
	let changeScopeRef = {} as ChangeScopeFromInitState<T>;
	let setDataStateRef: StoreHelpers<T>['setState'] = () => undefined;
	let resetRef: StoreHelpers<T>['reset'] = () => undefined;

	const stateCreator: StateCreator<T, [], [], T> = (set, get) => {
		const setDataState: StoreHelpers<T>['setState'] = (updater) => {
			assertClientWrite('setState');
			const current = get();
			const partial = typeof updater === 'function' ? updater(current) : updater;
			set({ ...current, ...partial });
		};

		const applyScope = (path: string, patch: Partial<unknown>) => {
			assertClientWrite('changeScope');
			const current = get();
			const next = mergeScope(current, patch as Partial<T>, path);
			set(next);
		};

		changeScopeRef = buildChangeScope(initState, applyScope);

		resetRef = () => {
			assertClientWrite('reset');
			set(getInitTemplate());
		};

		setDataStateRef = setDataState;

		const setData: CreateStoreApi<T>['set'] = (partial) => {
			assertClientWrite('set');
			set({ ...get(), ...partial });
		};

		const api: CreateStoreApi<T> = {
			initState,
			setState: setDataState,
			reset: resetRef,
			changeScope: changeScopeRef,
			get,
			set: setData,
		};

		actionsRef = createActions?.(api) ?? ({} as A);

		return initState;
	};

	const creator =
		options?.persist || options?.middleware || options?.devtools
			? composeMiddleware(stateCreator, options)
			: stateCreator;

	const useStore = create<T>()(creator);

	// The middleware chain is composed behind casts, so the `persist` API is not on `useStore`'s type.
	const persistApi = (useStore as unknown as { persist?: { rehydrate: () => Promise<void> | void } }).persist;

	return {
		useStore,
		initState,
		/**
		 * Applies the persisted snapshot. Persisted stores are created with `skipHydration`, so this has
		 * to run from a client effect; on a server render there is no storage and nothing to apply.
		 * No-op for a store created without `persist`.
		 */
		hydrate: async () => {
			assertClientWrite('hydrate');
			await persistApi?.rehydrate();
		},
		get changeScope() {
			return changeScopeRef;
		},
		get actions() {
			return actionsRef;
		},
		reset: () => {
			assertClientWrite('reset');
			resetRef();
		},
		setState: (updater: Parameters<StoreHelpers<T>['setState']>[0]) => {
			assertClientWrite('setState');
			setDataStateRef(updater);
		},
		getState: useStore.getState,
		subscribe: useStore.subscribe,
	};
};

/** @deprecated Use `StoreData` — Zustand state is data-only */
export type StoreState<T extends Payload, _A extends Payload = Record<string, never>> = T;

export type StoreData<T extends Payload> = T;

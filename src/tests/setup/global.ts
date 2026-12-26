import { vi } from 'vitest';

import { cookieJar } from '../helpers/cookies';

// Next resolves this marker through its `react-server` condition. Vitest needs a no-op
// replacement when unit tests directly import server-only modules such as `src/proxy.ts`.
vi.mock('server-only', () => ({}));

// The BFF session/config modules fail fast at import when these are missing — that check is the
// point, so give the suite its own values instead of weakening it. `||=` leaves a real local `.env`
// alone. The secret only has to be non-empty: the key is its SHA-256 digest.
process.env.SESSION_SECRET ||= 'unit-test-session-secret';
process.env.BACKEND_API_URL ||= 'http://backend.test';

// `cookies()` has no request scope outside a server render. Route the BFF session helpers onto the
// shared in-memory jar; tests that touch it call `cookieJar.reset()` themselves.
vi.mock('next/headers', () => ({ cookies: async () => cookieJar.store }));

// `sonner` is a browser/UI toast lib; stub it so units that toast (stores, query-client, mutation
// hook) run in a node env without a DOM.
vi.mock('sonner', () => ({
	toast: { success: vi.fn(), error: vi.fn(), message: vi.fn() },
}));

// The dev HTTP logger renders colored `console.group` trees on every request — pure noise in tests.
// It is a no-op in production anyway (`httpClient` guards on NODE_ENV); silence it here too.
vi.mock('@/services/adapters/logger', () => ({ logHttp: vi.fn() }));

// Minimal in-memory `localStorage` so persisted Zustand stores
// hydrate cleanly under the node environment instead of warning about a missing Web Storage API.
if (typeof globalThis.localStorage === 'undefined') {
	const store = new Map<string, string>();
	globalThis.localStorage = {
		getItem: (key) => (store.has(key) ? store.get(key)! : null),
		setItem: (key, value) => void store.set(key, String(value)),
		removeItem: (key) => void store.delete(key),
		clear: () => store.clear(),
		key: (index) => Array.from(store.keys())[index] ?? null,
		get length() {
			return store.size;
		},
	} as Storage;
}

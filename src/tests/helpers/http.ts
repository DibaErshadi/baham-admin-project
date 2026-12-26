import { vi } from 'vitest';

/** Build a `Response` whose body is the JSON `body`, like the real backend returns. */
export const jsonResponse = (body: unknown, status = 200): Response =>
	new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Wrap a payload in the backend's `{ success, data }` envelope that `httpClient` unwraps. */
export const okEnvelope = (data: unknown) => ({ success: true, data });

/**
 * Replace global `fetch` with a mock that resolves `response` (a `Response` or a thunk returning
 * one). Returns the mock so callers can assert on the URL/init it received. Pair with
 * `vi.unstubAllGlobals()` (or `restoreAllMocks`) in an `afterEach`.
 */
export const stubFetch = (response: Response | (() => Response | Promise<Response>)) => {
	// Typed with `fetch`'s own parameters so `mock.calls` carries the url/init instead of `never`.
	const fetchMock = vi.fn(async (..._args: Parameters<typeof fetch>) =>
		typeof response === 'function' ? response() : response,
	);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
};

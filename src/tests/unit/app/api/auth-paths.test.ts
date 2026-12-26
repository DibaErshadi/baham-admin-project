import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AUTH_PATH as BFF_AUTH_PATH } from '@/app/api/_lib/auth';
import { Endpoint } from '@/services/api/auth/endpoints';
import { AUTH_PATH } from '@/services/api/auth/paths';
import { jsonResponse, okEnvelope, stubFetch } from '@/tests/helpers/http';

/**
 * The BFF only seals a session for the exact paths it recognizes. If the client ever called a path
 * the route no longer special-cases, the call would still succeed — through the generic proxy
 * branch, which returns the backend token straight to client JS. There is no error to notice, so
 * this pairing is pinned here rather than left to review.
 */
describe('auth path contract', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('gives the BFF and the client resource the same paths', () => {
		expect(BFF_AUTH_PATH).toBe(AUTH_PATH);
	});

	it.each([
		['login', Endpoint.login, AUTH_PATH.login],
		['verifyOtp', Endpoint.verifyOtp, AUTH_PATH.verifyOtp],
		['logout', Endpoint.logout, AUTH_PATH.logout],
	] as const)('routes %s to the path the BFF special-cases', async (_name, endpoint, path) => {
		const fetchMock = stubFetch(jsonResponse(okEnvelope({})));

		await endpoint.request({} as never);

		expect(fetchMock.mock.calls[0]![0]).toBe(`/api/bff/${path}`);
	});

	it('reads the session from the BFF-internal path instead of the backend', async () => {
		const fetchMock = stubFetch(jsonResponse(okEnvelope(null)));

		await Endpoint.me.request();

		expect(fetchMock.mock.calls[0]![0]).toBe(`/api/bff/${AUTH_PATH.me}`);
		// A backend-shaped `me` path would be forwarded upstream instead of answered from the cookie.
		expect(AUTH_PATH.me).toBe('session/me');
	});
});

/**
 * The route asserts the same pairing at module load, so a missing row cannot reach production. This
 * covers the guard itself: the check is worthless if it silently stops firing.
 */
describe('SPECIAL_ROUTES fail-closed guard', () => {
	const ROUTE = '@/app/api/bff/[...path]/route';

	beforeEach(() => vi.resetModules());
	afterEach(() => vi.doUnmock('@/app/api/_lib/auth'));

	it('loads when every AUTH_PATH entry has a row', async () => {
		await expect(import(ROUTE)).resolves.toBeDefined();
	});

	it('throws at module load when an AUTH_PATH entry has no row', async () => {
		const actual = await import('@/app/api/_lib/auth');
		vi.doMock('@/app/api/_lib/auth', () => ({
			...actual,
			// A session-opening flow added to AUTH_PATH but never given a SPECIAL_ROUTES row.
			AUTH_PATH: { ...actual.AUTH_PATH, resetPassword: 'v1/auth/reset-password' },
		}));
		vi.resetModules();

		await expect(import(ROUTE)).rejects.toThrow(/resetPassword/);
	});
});

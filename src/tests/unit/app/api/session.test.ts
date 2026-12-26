import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SESSION_COOKIE } from '@/app/api/_lib/config';
import {
	clearSession,
	MAX_SESSION_COOKIE_VALUE_BYTES,
	readSession,
	resolveProfile,
	SessionCookieTooLargeError,
	writeSession,
} from '@/app/api/_lib/session';
import { AUTH_INFO_PATH } from '@/services/api/auth/paths';
import { cookieJar } from '@/tests/helpers/cookies';
import { makeSessionIdentity } from '@/tests/helpers/factories';
import { jsonResponse, okEnvelope, stubFetch } from '@/tests/helpers/http';

beforeEach(() => cookieJar.reset());
afterEach(() => vi.unstubAllGlobals());

describe('seal / unseal round trip', () => {
	it('reads back exactly what was written', async () => {
		const session = { token: 'backend-token', identity: makeSessionIdentity() };

		await writeSession(session);

		expect(await readSession()).toEqual(session);
	});

	it('never stores the token in a readable form', async () => {
		await writeSession({ token: 'backend-token', identity: makeSessionIdentity() });

		const sealed = cookieJar.values.get(SESSION_COOKIE)!;
		expect(sealed).not.toContain('backend-token');
		expect(sealed).not.toContain('admin');
	});

	it('writes the cookie as httpOnly, lax and path-scoped to the app', async () => {
		await writeSession({ token: 't', identity: makeSessionIdentity() });

		expect(cookieJar.options.get(SESSION_COOKIE)).toMatchObject({ httpOnly: true, sameSite: 'lax', path: '/' });
	});
});

describe('rejecting a session it did not write', () => {
	it.each([
		['a tampered value', 'not-a-sealed-cookie'],
		['plaintext JSON', JSON.stringify({ version: 1, token: 't', identity: {} })],
		['an empty string', ''],
	])('answers null for %s', async (_label, raw) => {
		cookieJar.seed(SESSION_COOKIE, raw);

		expect(await readSession()).toBeNull();
	});

	it('answers null when no cookie is present at all', async () => {
		expect(await readSession()).toBeNull();
	});
});

describe('expiry handling', () => {
	it('keeps a usable backend expiry', async () => {
		const expiresAt = Date.now() + 3_600_000;

		await writeSession({ token: 't', expiresAt, identity: makeSessionIdentity() });

		expect((await readSession())?.expiresAt).toBe(expiresAt);
	});

	/**
	 * A past or near-past expiry computes `maxAge <= 0`, and the browser drops the cookie as it is
	 * set: login answers 200 while every following request arrives anonymous. Below the floor the
	 * expiry is discarded from *both* the cookie and its sealed payload, so a fresh write can never
	 * read back as stale.
	 */
	it('discards an expiry below the minimum TTL and falls back to the default', async () => {
		await writeSession({ token: 't', expiresAt: Date.now() + 1_000, identity: makeSessionIdentity() });

		const session = await readSession();
		expect(session).not.toBeNull();
		expect(session?.expiresAt).toBeUndefined();
		expect(cookieJar.options.get(SESSION_COOKIE)?.maxAge).toBeGreaterThan(0);
	});
});

describe('cookie size budget', () => {
	// The guard is hard to trip while the identity stays an allowlist — that is the point. It exists
	// because before it, an oversized Set-Cookie was silently dropped by the browser and login
	// answered 200 into an anonymous session.
	it('refuses to write a sealed value past the budget instead of failing silently', async () => {
		// Random bytes, not a repeated character: the payload is deflated before sealing, so a
		// compressible fixture would shrink back under the budget and never reach the guard.
		const token = randomBytes(MAX_SESSION_COOKIE_VALUE_BYTES).toString('base64');
		const oversized = { token, identity: makeSessionIdentity() };

		await expect(writeSession(oversized)).rejects.toBeInstanceOf(SessionCookieTooLargeError);
		expect(cookieJar.values.has(SESSION_COOKIE)).toBe(false);
	});
});

describe('clearSession', () => {
	it('removes the cookie', async () => {
		await writeSession({ token: 't', identity: makeSessionIdentity() });

		await clearSession();

		expect(cookieJar.values.has(SESSION_COOKIE)).toBe(false);
		expect(await readSession()).toBeNull();
	});
});

describe('resolveProfile', () => {
	it('merges live accesses from AUTH_INFO_PATH while preserving sealed identity', async () => {
		const fetchMock = stubFetch(
			jsonResponse(
				okEnvelope({
					userId: 'other-id',
					username: 'spoofed',
					accesses: ['BAHAM_EVENT_LIST'],
					allCities: true,
					cityIds: [],
				}),
			),
		);
		const identity = makeSessionIdentity();

		const profile = await resolveProfile({ token: 'jwt-1', identity });

		expect(fetchMock.mock.calls[0]?.[0]).toBe(`http://backend.test/${AUTH_INFO_PATH}`);
		expect(profile.accesses).toEqual(['BAHAM_EVENT_LIST']);
		expect(profile.userId).toBe(identity.userId);
		expect(profile.username).toBe(identity.username);
	});

	it('falls back to sealed identity when AUTH_INFO_PATH fails', async () => {
		stubFetch(jsonResponse({ success: false, message: 'down' }, 503));
		const identity = makeSessionIdentity();

		await expect(resolveProfile({ token: 'jwt-1', identity })).resolves.toEqual(identity);
	});
});

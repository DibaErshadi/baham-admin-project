import { NextRequest } from 'next/server';

import { describe, expect, it } from 'vitest';

import { SESSION_COOKIE } from '@/app/api/_lib/config';
import { config, proxy } from '@/proxy';

const request = (pathname: string, cookie?: string): NextRequest =>
	new NextRequest(`https://app.test${pathname}`, cookie ? { headers: { cookie } } : undefined);

/**
 * The proxy is a *presence* check, not a validity check — it cannot unseal the cookie in its runtime.
 * Validity belongs to the server layouts, which can, and which clear a bad cookie on the way past.
 * Conflating the two would bounce a user with an expired cookie without ever cleaning it up.
 */
describe('proxy auth prefilter', () => {
	it('redirects a protected request with no session cookie to the sign-in page', () => {
		const response = proxy(request('/dashboard'));

		expect(response.status).toBe(307);
		expect(new URL(response.headers.get('location')!).pathname).toBe('/login');
	});

	it('allows a protected request when the session cookie exists', () => {
		const response = proxy(request('/dashboard', `${SESSION_COOKIE}=sealed-value`));

		expect(response.headers.get('location')).toBeNull();
	});

	it('lets a signed-out visitor reach the public sign-in route /login', () => {
		const response = proxy(request('/login'));

		expect(response.headers.get('location')).toBeNull();
	});

	// A public prefix must not accidentally open its siblings: `/loginable` is not `/login`.
	it('does not treat a path merely prefixed by a public one as public', () => {
		const response = proxy(request('/loginable'));

		expect(new URL(response.headers.get('location')!).pathname).toBe('/login');
	});

	it('exempts the BFF, build output and PWA artifacts from the matcher', () => {
		const [matcher] = config.matcher;
		const pattern = new RegExp(`^${matcher}$`);

		expect(pattern.test('/dashboard')).toBe(true);
		expect(pattern.test('/api/bff/api/v1/console/auth/login')).toBe(false);
		expect(pattern.test('/_next/static/chunk.js')).toBe(false);
		expect(pattern.test('/icons/192.png')).toBe(false);
		expect(pattern.test('/sw.js')).toBe(false);
	});
});

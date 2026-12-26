import type { NextRequest } from 'next/server';

import { beforeEach, describe, expect, it, vi } from 'vitest';

const { handleLogin, handleLogout, handleOtpVerification, handleSessionProfile, proxyRequest } = vi.hoisted(() => ({
	handleLogin: vi.fn(),
	handleLogout: vi.fn(),
	handleOtpVerification: vi.fn(),
	handleSessionProfile: vi.fn(),
	proxyRequest: vi.fn(),
}));

vi.mock('@/app/api/_lib/auth', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/app/api/_lib/auth')>()),
	handleLogin,
	handleOtpVerification,
	handleLogout,
	handleSessionProfile,
}));

vi.mock('@/app/api/_lib/proxy', async (importOriginal) => ({
	...(await importOriginal<typeof import('@/app/api/_lib/proxy')>()),
	proxyRequest,
}));

import { GET, POST } from '@/app/api/bff/[...path]/route';
import { AUTH_PATH } from '@/services/api/auth/paths';

const context = (path: string) => ({ params: Promise.resolve({ path: path.split('/') }) });

describe('BFF cache policy & path guards', () => {
	beforeEach(() => vi.clearAllMocks());

	it('overrides cache headers on session responses', async () => {
		handleSessionProfile.mockResolvedValue(
			new Response(JSON.stringify({ success: true, data: null }), {
				headers: { 'Cache-Control': 'public, max-age=3600' },
			}),
		);

		const response = await GET(new Request('https://app.test/api/bff/session/me') as NextRequest, {
			params: Promise.resolve({ path: ['session', 'me'] }),
		});

		expect(response.headers.get('Cache-Control')).toBe('private, no-store, max-age=0');
		expect(response.headers.get('Expires')).toBe('0');
	});

	it.each([AUTH_PATH.login, AUTH_PATH.verifyOtp, AUTH_PATH.logout])(
		'rejects GET for the POST-only special path %s',
		async (path) => {
			const response = await GET(new Request(`https://app.test/api/bff/${path}`) as NextRequest, context(path));

			expect(response.status).toBe(405);
			expect(response.headers.get('Allow')).toBe('POST');
			expect(response.headers.get('Cache-Control')).toBe('private, no-store, max-age=0');
			await expect(response.json()).resolves.toMatchObject({ code: 'BFF_METHOD_NOT_ALLOWED' });
		},
	);

	it('rejects POST for the GET-only session path', async () => {
		const response = await POST(
			new Request(`https://app.test/api/bff/${AUTH_PATH.me}`, { method: 'POST' }) as NextRequest,
			context(AUTH_PATH.me),
		);

		expect(response.status).toBe(405);
		expect(response.headers.get('Allow')).toBe('GET');
		await expect(response.json()).resolves.toMatchObject({ code: 'BFF_METHOD_NOT_ALLOWED' });
	});

	it.each([
		['dot segment bypass', ['v1', 'auth', '.', 'login']],
		['parent traversal', ['v1', 'auth', '..', 'auth', 'login']],
		['encoded slash', ['v1', 'auth/login']],
		['encoded query injection', ['v1', 'auth', 'login?x=1']],
		['encoded fragment', ['v1', 'auth', 'login#top']],
		['backslash', ['v1', 'auth\\login']],
	])('rejects unsafe path segments (%s) with 400 before proxy fallback', async (_label, segments) => {
		const response = await POST(new Request('https://app.test/api/bff/crafted', { method: 'POST' }) as NextRequest, {
			params: Promise.resolve({ path: segments }),
		});

		expect(response.status).toBe(400);
		expect(proxyRequest).not.toHaveBeenCalled();
		expect(response.headers.get('Cache-Control')).toBe('private, no-store, max-age=0');
		await expect(response.json()).resolves.toMatchObject({ code: 'BFF_INVALID_PATH' });
	});

	it('matches SPECIAL_ROUTES case-insensitively so uppercase variants cannot bypass auth handlers', async () => {
		handleLogin.mockResolvedValue(new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }));

		const response = await POST(
			new Request(`https://app.test/api/bff/${AUTH_PATH.login.toUpperCase()}`, { method: 'POST' }) as NextRequest,
			context(AUTH_PATH.login.toUpperCase()),
		);

		expect(handleLogin).toHaveBeenCalled();
		expect(proxyRequest).not.toHaveBeenCalled();
		expect(response.status).toBe(200);
	});

	it('forwards an unrecognized path to the proxy under any method', async () => {
		proxyRequest.mockResolvedValue(new Response(null, { status: 204 }));

		const response = await POST(
			new Request('https://app.test/api/bff/v1/service/example/fetch', { method: 'POST' }) as NextRequest,
			context('v1/service/example/fetch'),
		);

		expect(proxyRequest).toHaveBeenCalledWith(expect.anything(), 'v1/service/example/fetch');
		expect(response.status).toBe(204);
		expect(response.headers.get('Cache-Control')).toBe('private, no-store, max-age=0');
	});

	it('normalizes an unexpected handler failure and still applies private no-store headers', async () => {
		const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
		handleSessionProfile.mockRejectedValueOnce(new Error('session storage failed'));

		const response = await GET(
			new Request(`https://app.test/api/bff/${AUTH_PATH.me}`) as NextRequest,
			context(AUTH_PATH.me),
		);

		expect(response.status).toBe(500);
		expect(response.headers.get('Cache-Control')).toBe('private, no-store, max-age=0');
		await expect(response.json()).resolves.toMatchObject({ success: false, code: 'BFF_INTERNAL_ERROR' });
		expect(logged).toHaveBeenCalled();
		logged.mockRestore();
	});
});

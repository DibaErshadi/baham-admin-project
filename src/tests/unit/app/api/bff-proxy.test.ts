import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SESSION_COOKIE } from '@/app/api/_lib/config';
import { proxyRequest } from '@/app/api/_lib/proxy';
import { writeSession } from '@/app/api/_lib/session';
import { cookieJar } from '@/tests/helpers/cookies';
import { makeSessionIdentity } from '@/tests/helpers/factories';
import { jsonResponse, okEnvelope, stubFetch } from '@/tests/helpers/http';

const BACKEND = 'http://backend.test';

const signIn = () => writeSession({ token: 'backend-jwt-value', identity: makeSessionIdentity() });

describe('BFF proxy forwarding', () => {
	beforeEach(() => cookieJar.reset());
	afterEach(() => vi.unstubAllGlobals());

	it('sends the cookie token upstream as a Bearer header', async () => {
		await signIn();
		const fetchMock = stubFetch(jsonResponse(okEnvelope({ items: [] })));

		await proxyRequest(new Request('https://app.test/api/bff/v1/service/example/fetch'), 'v1/service/example/fetch');

		const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
		expect(headers.get('authorization')).toBe('Bearer backend-jwt-value');
	});

	it('omits the Authorization header when there is no session', async () => {
		const fetchMock = stubFetch(jsonResponse(okEnvelope({ items: [] })));

		await proxyRequest(new Request('https://app.test/api/bff/v1/service/example/fetch'), 'v1/service/example/fetch');

		const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
		expect(headers.has('authorization')).toBe(false);
	});

	it('forwards method, body and query string to the fixed backend host', async () => {
		const fetchMock = stubFetch(jsonResponse(okEnvelope({ ok: true })));
		const request = new Request('https://app.test/api/bff/v1/service/example/fetch?page=2&size=20', {
			method: 'POST',
			body: JSON.stringify({ from: 1, size: 10 }),
			headers: { 'content-type': 'application/json' },
		});

		await proxyRequest(request, 'v1/service/example/fetch');

		const [url, init] = fetchMock.mock.calls[0]!;
		expect(url).toBe(`${BACKEND}/v1/service/example/fetch?page=2&size=20`);
		expect(init?.method).toBe('POST');
		expect(init?.body?.toString()).toBe('{"from":1,"size":10}');
	});

	it('does not leak non-allowlisted request headers upstream', async () => {
		await signIn();
		const fetchMock = stubFetch(jsonResponse(okEnvelope(null)));
		const request = new Request('https://app.test/api/bff/v1/service/example/fetch', {
			headers: { cookie: `${SESSION_COOKIE}=sealed`, 'x-injected': 'nope', accept: 'application/json' },
		});

		await proxyRequest(request, 'v1/service/example/fetch');

		const headers = new Headers(fetchMock.mock.calls[0]?.[1]?.headers);
		expect(headers.has('cookie')).toBe(false);
		expect(headers.has('x-injected')).toBe(false);
		expect(headers.get('accept')).toBe('application/json');
	});

	it('returns a stable 400 when the incoming request body cannot be read', async () => {
		const request = new Request('https://app.test/api/bff/x', { method: 'POST' });
		vi.spyOn(request, 'arrayBuffer').mockRejectedValueOnce(new TypeError('request stream failed'));
		const fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);

		const response = await proxyRequest(request, 'x');

		expect(fetchMock).not.toHaveBeenCalled();
		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toMatchObject({ code: 'BFF_REQUEST_BODY_UNREADABLE' });
	});
});

describe('BFF proxy responses', () => {
	beforeEach(() => cookieJar.reset());
	afterEach(() => vi.unstubAllGlobals());

	it('clears the session cookie when the backend answers 401', async () => {
		await signIn();
		stubFetch(jsonResponse({ success: false, message: 'unauthorized' }, 401));

		const response = await proxyRequest(new Request('https://app.test/api/bff/x'), 'x');

		expect(response.status).toBe(401);
		expect(cookieJar.values.has(SESSION_COOKIE)).toBe(false);
	});

	it('forwards allowlisted response headers, including a manual redirect target', async () => {
		stubFetch(
			new Response(null, {
				status: 302,
				headers: { location: `${BACKEND}/elsewhere`, 'set-cookie': 'upstream=1', etag: 'W/"7"' },
			}),
		);

		const response = await proxyRequest(new Request('https://app.test/api/bff/x'), 'x');

		expect(response.headers.get('location')).toBe(`${BACKEND}/elsewhere`);
		expect(response.headers.get('etag')).toBe('W/"7"');
		expect(response.headers.get('set-cookie')).toBeNull();
	});

	it('answers a HEAD request without a body', async () => {
		stubFetch(jsonResponse(okEnvelope({ items: [] })));

		const response = await proxyRequest(new Request('https://app.test/api/bff/x', { method: 'HEAD' }), 'x');

		expect(await response.text()).toBe('');
	});

	it('maps an upstream timeout to 504 with a machine-readable code', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new DOMException('The operation was aborted due to timeout', 'TimeoutError');
			}),
		);

		const response = await proxyRequest(new Request('https://app.test/api/bff/x'), 'x');

		expect(response.status).toBe(504);
		await expect(response.json()).resolves.toMatchObject({ success: false, code: 'BFF_UPSTREAM_TIMEOUT' });
	});

	it('maps an unreachable backend to 502 with a machine-readable code', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new TypeError('fetch failed');
			}),
		);

		const response = await proxyRequest(new Request('https://app.test/api/bff/x'), 'x');

		expect(response.status).toBe(502);
		await expect(response.json()).resolves.toMatchObject({ success: false, code: 'BFF_UPSTREAM_UNREACHABLE' });
	});

	it('maps an interrupted upstream body to a stable 502', async () => {
		const body = new ReadableStream({
			start(controller) {
				controller.error(new Error('upstream stream interrupted'));
			},
		});
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => new Response(body, { status: 200 })),
		);

		const response = await proxyRequest(new Request('https://app.test/api/bff/x'), 'x');

		expect(response.status).toBe(502);
		await expect(response.json()).resolves.toMatchObject({ code: 'BFF_UPSTREAM_INVALID_RESPONSE' });
	});
});

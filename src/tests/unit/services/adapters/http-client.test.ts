import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/services/adapters/api-error';
import { publicFileUrl } from '@/services/adapters/config';
import { createResource, download } from '@/services/adapters/endpoint';
import { httpClient } from '@/services/adapters/http-client';

import { jsonResponse, okEnvelope, stubFetch } from '../../../helpers/http';

describe('httpClient', () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	describe('success path', () => {
		it('unwraps the { success, data } envelope down to the payload', async () => {
			stubFetch(jsonResponse(okEnvelope({ id: 7, name: 'x' })));
			await expect(httpClient.post('api/v1/console/x')).resolves.toEqual({ id: 7, name: 'x' });
		});

		it('POST targets the BFF base, sends a JSON body + headers + same-origin credentials', async () => {
			const fetchMock = stubFetch(jsonResponse(okEnvelope(null)));

			await httpClient.post('api/v1/console/tenants/list', { q: 'term' });

			expect(fetchMock).toHaveBeenCalledTimes(1);
			const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
			expect(url).toBe('/api/bff/api/v1/console/tenants/list');
			expect(init.method).toBe('POST');
			expect(init.body).toBe(JSON.stringify({ q: 'term' }));
			expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
			expect(init.credentials).toBe('same-origin');
		});

		it('POST with no data sends an empty-object body', async () => {
			const fetchMock = stubFetch(jsonResponse(okEnvelope(null)));
			await httpClient.post('api/v1/console/x');
			const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
			expect(init.body).toBe('{}');
		});

		it('normalizes a leading slash and still targets the BFF proxy', async () => {
			const fetchMock = stubFetch(jsonResponse(okEnvelope({ ok: true })));
			await httpClient.post('/health');
			const [url] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
			expect(url).toBe('/api/bff/health');
		});

		it('GET uses the GET method and no body', async () => {
			const fetchMock = stubFetch(jsonResponse(okEnvelope({ me: 1 })));
			await httpClient.get('session/me');
			const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
			expect(init.method).toBe('GET');
			expect(init.body).toBeUndefined();
		});

		it('upload appends array files and scalar values cleanly into FormData', async () => {
			const fetchMock = stubFetch(jsonResponse(okEnvelope({ uploaded: true })));
			const first = new Blob(['a'], { type: 'text/plain' });
			const second = new Blob(['b'], { type: 'text/plain' });

			await httpClient.upload('v1/files', { files: [first, second], tags: ['x', 'y'], empty: null });

			const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
			const body = init.body as FormData;
			expect(body).toBeInstanceOf(FormData);
			expect(body.getAll('files')).toHaveLength(2);
			expect(body.getAll('tags')).toEqual(['x', 'y']);
			expect(body.has('empty')).toBe(false);
		});

		it('supports POST binary downloads for JSON-body file endpoints', async () => {
			const fetchMock = stubFetch(
				new Response(new Uint8Array([1, 2, 3]), {
					status: 200,
					headers: { 'content-type': 'image/png', 'content-disposition': 'inline; filename="kyc.png"' },
				}),
			);
			const files = createResource('kycFiles', {
				get: download<{ kycId: string }>('api/v1/console/kyc-files/get', 'post'),
			});

			const result = await files.get.request({ kycId: 'k-1' });

			const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
			expect(url).toBe('/api/bff/api/v1/console/kyc-files/get');
			expect(init.method).toBe('POST');
			expect(init.body).toBe(JSON.stringify({ kycId: 'k-1' }));
			expect(result.filename).toBe('kyc.png');
			expect(result.blob.size).toBe(3);
		});

		it('builds same-origin BFF URLs for public files', () => {
			expect(publicFileUrl('abc-123')).toBe('/api/bff/api/v1/files/abc-123');
		});
	});

	describe('error path', () => {
		it('throws ApiError when the envelope is success:false (even on HTTP 200)', async () => {
			stubFetch(jsonResponse({ success: false, message: 'خطای دامنه' }, 200));
			const promise = httpClient.post('api/v1/console/x');
			await expect(promise).rejects.toBeInstanceOf(ApiError);
			await expect(promise).rejects.toMatchObject({ status: 200, message: 'خطای دامنه' });
		});

		it('throws ApiError on a non-2xx HTTP status', async () => {
			stubFetch(jsonResponse({ message: 'خطای سرور', code: 'ERR_X' }, 500));
			await expect(httpClient.post('api/v1/console/x')).rejects.toMatchObject({
				status: 500,
				code: 'ERR_X',
				message: 'خطای سرور',
			});
		});

		it('on 401 throws ApiError(401) and dispatches a token-expired event', async () => {
			const dispatchEvent = vi.fn();
			class MockCustomEvent<T> {
				type: string;
				detail: T;
				constructor(type: string, init?: { detail: T }) {
					this.type = type;
					this.detail = init?.detail as T;
				}
			}
			vi.stubGlobal('document', { dispatchEvent });
			vi.stubGlobal('CustomEvent', MockCustomEvent);
			stubFetch(jsonResponse({ message: 'توکن منقضی شده' }, 401));

			await expect(httpClient.get('session/me')).rejects.toMatchObject({
				status: 401,
				message: 'توکن منقضی شده',
			});

			expect(dispatchEvent).toHaveBeenCalledTimes(1);
			const event = dispatchEvent.mock.calls[0]?.[0] as { type: string; detail: { statusCode: number } };
			expect(event.type).toBe('token-expired');
			expect(event.detail.statusCode).toBe(401);
		});

		it('maps a network failure to ApiError { status: 0, code: ERR_NETWORK }', async () => {
			vi.stubGlobal(
				'fetch',
				vi.fn(async () => {
					throw new Error('connection refused');
				}),
			);
			await expect(httpClient.post('api/v1/console/x')).rejects.toMatchObject({ status: 0, code: 'ERR_NETWORK' });
		});

		it('maps an abort/timeout to ApiError { status: 0, code: ETIMEDOUT }', async () => {
			vi.stubGlobal(
				'fetch',
				vi.fn(async () => {
					throw new DOMException('timed out', 'TimeoutError');
				}),
			);
			await expect(httpClient.post('api/v1/console/x')).rejects.toMatchObject({ status: 0, code: 'ETIMEDOUT' });
		});
	});
});

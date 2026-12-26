import { ApiError } from './api-error';
import { config } from './config';
import { envelope } from './envelope';
import { logHttp } from './logger';

type RequestInitX = RequestInit & { timeoutMs?: number };

const DEBUG = process.env.NODE_ENV !== 'production';

const now = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now());

const dispatchTokenExpired = (message?: string) => {
	if (typeof document === 'undefined') return;
	document.dispatchEvent(
		new CustomEvent('token-expired', { detail: { message: message || 'توکن منقضی شده', statusCode: 401 } }),
	);
};

const request = async <T>(path: string, init: RequestInitX = {}): Promise<T> => {
	// Every client request goes through the same-origin BFF; endpoint paths are backend-relative.
	const url = `${config.baseURL}/${path.replace(/^\/+/, '')}`;
	const { timeoutMs, ...rest } = init;
	const method = (rest.method ?? 'GET').toUpperCase();
	const headers = { ...config.headers, ...rest.headers } as Record<string, string>;
	// A multipart body carries its own `Content-Type` with the generated boundary; sending the JSON
	// default instead would leave the upstream parser without a boundary and the body unreadable.
	if (rest.body instanceof FormData) delete headers['Content-Type'];
	const start = now();

	let response: Response;
	try {
		response = await fetch(url, {
			...rest,
			headers,
			signal: rest.signal ?? AbortSignal.timeout(timeoutMs ?? config.timeout),
			credentials: 'same-origin',
		});
	} catch (error) {
		const code = error instanceof DOMException && error.name === 'TimeoutError' ? 'ETIMEDOUT' : 'ERR_NETWORK';
		if (DEBUG) {
			logHttp({
				method,
				url,
				status: 0,
				ok: false,
				durationMs: now() - start,
				requestBody: rest.body,
				requestHeaders: headers,
				error,
			});
		}
		throw new ApiError({ status: 0, code });
	}

	const body: unknown = await response.json().catch(() => null);

	const log = (ok: boolean) => {
		if (!DEBUG) return;
		logHttp({
			method,
			url,
			status: response.status,
			ok,
			durationMs: now() - start,
			requestBody: rest.body,
			requestHeaders: headers,
			responseBody: body,
			responseHeaders: Object.fromEntries(response.headers.entries()),
		});
	};

	if (response.status === 401) {
		log(false);
		dispatchTokenExpired(envelope.message(body));
		throw new ApiError({ status: 401, message: envelope.message(body) });
	}

	if (!envelope.isSuccess(body, response.status)) {
		log(false);
		throw new ApiError({
			status: response.status,
			code: envelope.code(body),
			message: envelope.message(body),
			payload: body,
		});
	}

	log(true);
	// The envelope contract owns the unwrap; a bare (non-enveloped) resource passes through untouched
	// so a backend that answers the payload directly is not dropped.
	return envelope.unwrap(body) as T;
};

// Plain values are stringified and `File`/`Blob` values are appended untouched (including arrays),
// so an upload endpoint declares an ordinary params object and never hand-builds a `FormData`.
const toFormData = (params?: unknown): FormData => {
	if (params instanceof FormData) return params;

	const form = new FormData();
	const appendEntry = (key: string, value: unknown) => {
		if (value === undefined || value === null) return;
		form.append(key, value instanceof Blob ? value : String(value));
	};

	if (params && typeof params === 'object') {
		for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
			if (Array.isArray(value)) value.forEach((item) => appendEntry(key, item));
			else appendEntry(key, value);
		}
	}
	return form;
};

// ─── File download ──────────────────────────────────────────────────────────

export type DownloadResult = { blob: Blob; filename: string | null };

// `content-disposition` is the only place the backend names the file, and it is on the BFF's response
// header allowlist for exactly this reason. Both the quoted and the RFC 5987 (`filename*`) forms
// appear in the wild, so the extended one wins when present.
const parseFilename = (disposition: string | null): string | null => {
	if (!disposition) return null;

	const extended = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(disposition);
	if (extended?.[1]) {
		try {
			return decodeURIComponent(extended[1].trim().replace(/^"|"$/g, ''));
		} catch {
			return extended[1].trim().replace(/^"|"$/g, '');
		}
	}

	const plain = /filename="?([^";]+)/i.exec(disposition);
	return plain?.[1]?.trim() || null;
};

/**
 * Reads a non-JSON response body as a `Blob`.
 *
 * `request` unwraps the envelope and would throw on a `text/csv` body, so a file export cannot ride
 * it. Failures are still surfaced as the same `ApiError` every other call throws: a backend answers
 * an authorization/validation failure with the JSON envelope even on a route whose success path is
 * CSV, so the error branch parses it back out.
 */
const download = async (
	path: string,
	init: RequestInitX & { method?: 'GET' | 'POST'; data?: unknown } = {},
): Promise<DownloadResult> => {
	const url = `${config.baseURL}/${path.replace(/^\/+/, '')}`;
	const { timeoutMs, method = 'GET', data, ...rest } = init;
	const headers =
		method === 'POST'
			? ({ ...config.headers, ...rest.headers } as Record<string, string>)
			: (rest.headers as Record<string, string> | undefined);
	const start = now();

	let response: Response;
	try {
		response = await fetch(url, {
			...rest,
			method,
			...(headers ? { headers } : {}),
			...(method === 'POST' ? { body: JSON.stringify(data ?? {}) } : {}),
			signal: rest.signal ?? AbortSignal.timeout(timeoutMs ?? config.uploadTimeout),
			credentials: 'same-origin',
		});
	} catch (error) {
		const code = error instanceof DOMException && error.name === 'TimeoutError' ? 'ETIMEDOUT' : 'ERR_NETWORK';
		if (DEBUG) logHttp({ method, url, status: 0, ok: false, durationMs: now() - start, error });
		throw new ApiError({ status: 0, code });
	}

	const log = (ok: boolean, responseBody?: unknown) => {
		if (!DEBUG) return;
		logHttp({
			method,
			url,
			status: response.status,
			ok,
			durationMs: now() - start,
			responseBody,
			responseHeaders: Object.fromEntries(response.headers.entries()),
		});
	};

	if (response.status === 401) {
		const body: unknown = await response.json().catch(() => null);
		log(false, body);
		dispatchTokenExpired(envelope.message(body));
		throw new ApiError({ status: 401, message: envelope.message(body) });
	}

	if (!response.ok) {
		const body: unknown = await response.json().catch(() => null);
		log(false, body);
		throw new ApiError({ status: response.status, code: envelope.code(body), message: envelope.message(body) });
	}

	const filename = parseFilename(response.headers.get('content-disposition'));
	log(true, filename ? `[Blob: ${filename}]` : '[Blob]');
	return { blob: await response.blob(), filename };
};

// A JSON write is the same call four times over, so the verb is the only thing that varies. `delete`
// takes an optional body because most backends carry the identity in the path or query string, but a
// few expect it in the body — supporting both here keeps the endpoint DSL free to choose.
const jsonWrite =
	(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE') =>
	<T>(path: string, data?: unknown, init: RequestInitX = {}): Promise<T> =>
		request<T>(path, {
			...init,
			method,
			...(method === 'DELETE' && data === undefined ? {} : { body: JSON.stringify(data ?? {}) }),
		});

export const httpClient = {
	post: jsonWrite('POST'),
	put: jsonWrite('PUT'),
	patch: jsonWrite('PATCH'),
	// `delete` is a reserved word as a bare identifier but fine as a property name.
	delete: jsonWrite('DELETE'),
	get: <T>(path: string, init: RequestInitX = {}): Promise<T> => request<T>(path, { ...init, method: 'GET' }),
	// A file can be far slower than a JSON round-trip, so uploads get their own ceiling instead of the
	// shared request timeout (the BFF widens its upstream timeout for multipart the same way).
	upload: <T>(path: string, data?: unknown, init: RequestInitX = {}): Promise<T> =>
		request<T>(path, { timeoutMs: config.uploadTimeout, ...init, method: 'POST', body: toFormData(data) }),
	download,
};

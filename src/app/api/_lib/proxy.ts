import { NextResponse } from 'next/server';

import { serverConfig } from './config';
import { clearSession, readSession } from './session';

// ─── JSON & Error Responses ─────────────────────────────────────────────────

export type JsonRecord = Record<string, unknown>;

export const parseRecord = (body: ArrayBuffer | null): JsonRecord => {
	if (!body) return {};
	try {
		const value: unknown = JSON.parse(new TextDecoder().decode(body));
		return value && typeof value === 'object' && !Array.isArray(value) ? (value as JsonRecord) : {};
	} catch {
		return {};
	}
};

export const BFF_ERROR = {
	internalError: { status: 500, code: 'BFF_INTERNAL_ERROR', message: 'خطای داخلی در درگاه ارتباطی رخ داد.' },
	invalidPath: { status: 400, code: 'BFF_INVALID_PATH', message: 'مسیر درخواست نامعتبر است.' },
	methodNotAllowed: { status: 405, code: 'BFF_METHOD_NOT_ALLOWED', message: 'روش درخواست پشتیبانی نمی‌شود.' },
	requestBodyUnreadable: {
		status: 400,
		code: 'BFF_REQUEST_BODY_UNREADABLE',
		message: 'بدنه درخواست قابل خواندن نیست.',
	},
	rateLimited: {
		status: 429,
		code: 'BFF_RATE_LIMITED',
		message: 'تعداد تلاش‌ها بیش از حد مجاز است. لطفاً بعداً تلاش کنید.',
	},
	sessionTooLarge: {
		status: 502,
		code: 'BFF_SESSION_TOO_LARGE',
		message: 'اطلاعات نشست دریافتی از سرور بیش از حد مجاز است.',
	},
	tokenMissing: { status: 502, code: 'BFF_TOKEN_MISSING', message: 'توکن از سرور دریافت نشد' },
	upstreamInvalidResponse: {
		status: 502,
		code: 'BFF_UPSTREAM_INVALID_RESPONSE',
		message: 'پاسخ سرور کامل یا قابل خواندن نیست.',
	},
	upstreamTimeout: { status: 504, code: 'BFF_UPSTREAM_TIMEOUT', message: 'پاسخ سرور بیش از حد طول کشید' },
	upstreamUnreachable: { status: 502, code: 'BFF_UPSTREAM_UNREACHABLE', message: 'خطا در ارتباط با سرور' },
} as const;

export type BffErrorKind = keyof typeof BFF_ERROR;

export const errorResponse = (kind: BffErrorKind, headers?: HeadersInit): NextResponse => {
	const { status, code, message } = BFF_ERROR[kind];
	return NextResponse.json({ success: false, code, message }, { status, headers });
};

// ─── Generic Upstream Proxy ─────────────────────────────────────────────────

const REQUEST_HEADERS = ['accept', 'accept-language', 'content-type'] as const;
const RESPONSE_HEADERS = [
	'allow',
	'cache-control',
	'content-disposition',
	'content-language',
	'content-type',
	'etag',
	'last-modified',
	'location',
	'retry-after',
] as const;

export type ProxyResponseContext = {
	requestBody: ArrayBuffer | null;
	responseBody: ArrayBuffer;
	upstreamResponse: Response;
};

type ProxyResponseHandler = (context: ProxyResponseContext) => Promise<NextResponse | null>;

const forwardHeaders = (source: Headers, names: readonly string[]): Headers => {
	const headers = new Headers();
	for (const name of names) {
		const value = source.get(name);
		if (value) headers.set(name, value);
	}
	return headers;
};

export const upstreamResponse = (request: Request, response: Response, body: ArrayBuffer): NextResponse => {
	const hasNoBody = request.method === 'HEAD' || response.status === 204 || response.status === 304;
	return new NextResponse(hasNoBody ? null : body, {
		status: response.status,
		statusText: response.statusText,
		headers: forwardHeaders(response.headers, RESPONSE_HEADERS),
	});
};

/** Forwards one same-origin BFF request to the fixed server-only backend host. */
export const proxyRequest = async (
	request: Request,
	path: string,
	handleResponse?: ProxyResponseHandler,
): Promise<NextResponse> => {
	const session = await readSession();
	const headers = forwardHeaders(request.headers, REQUEST_HEADERS);
	if (session?.token) headers.set('authorization', `Bearer ${session.token}`);

	const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
	let requestBody: ArrayBuffer | null;
	try {
		requestBody = hasBody ? await request.arrayBuffer() : null;
	} catch {
		return errorResponse('requestBodyUnreadable');
	}

	const search = new URL(request.url).search;
	const isUpload = !!headers.get('content-type')?.toLowerCase().startsWith('multipart/form-data');
	const timeoutMs = isUpload ? serverConfig.backendUploadTimeoutMs : serverConfig.backendFetchTimeoutMs;

	let response: Response;
	try {
		response = await fetch(`${serverConfig.backendApiUrl}/${path}${search}`, {
			method: request.method,
			headers,
			body: requestBody ? Buffer.from(requestBody) : undefined,
			redirect: 'manual',
			cache: 'no-store',
			signal: AbortSignal.timeout(timeoutMs),
		});
	} catch (error) {
		const isTimeout = error instanceof DOMException && error.name === 'TimeoutError';
		return errorResponse(isTimeout ? 'upstreamTimeout' : 'upstreamUnreachable');
	}

	if (response.status === 401) await clearSession();

	let responseBody: ArrayBuffer;
	try {
		responseBody = await response.arrayBuffer();
	} catch {
		return errorResponse('upstreamInvalidResponse');
	}

	const handled = await handleResponse?.({ requestBody, responseBody, upstreamResponse: response });
	return handled ?? upstreamResponse(request, response, responseBody);
};

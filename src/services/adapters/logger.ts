/**
 * Dev-only HTTP logger for `httpClient` — never runs in production (the caller guards on
 * `NODE_ENV`). Renders ONE collapsed, color-coded console group per request, organised into
 * two nested sub-groups so request and response read as distinct sections:
 *
 *   ▸ POST  projects/all  200  42ms          ← method pill · full path · status pill · timing
 *       📤 Request                            ← url · body · headers
 *       📥 Response                           ← message · code · payload · headers   (❌ Error on failure)
 *
 * The path is stripped of the BFF/version prefixes (`/api/bff`, `api/v1/console`, `/api`) down to
 * the readable `feature/action` (e.g. `projects/all`). Timing is colour-coded by speed (fast/slow).
 */

import { envelope } from './envelope';

export type HttpLogEntry = {
	method: string;
	url: string;
	/** 0 = network / timeout failure (no HTTP response was received). */
	status: number;
	ok: boolean;
	durationMs: number;
	requestBody?: unknown;
	requestHeaders?: Record<string, string>;
	responseBody?: unknown;
	responseHeaders?: Record<string, string>;
	error?: unknown;
};

// ─── Colors ───────────────────────────────────────────────────────────────────

const METHOD_COLORS: Record<string, string> = {
	GET: '#0a7a5f',
	POST: '#0b69c7',
	PUT: '#a66a00',
	PATCH: '#a66a00',
	DELETE: '#c0392b',
};

const methodColor = (method: string): string => METHOD_COLORS[method] ?? '#555';

const statusColor = (status: number): string => {
	if (status === 0) return '#c0392b'; // network / timeout
	if (status < 300) return '#0a7a5f'; // 2xx
	if (status < 400) return '#a66a00'; // 3xx
	if (status < 500) return '#c0703b'; // 4xx
	return '#c0392b'; // 5xx
};

const durationColor = (ms: number): string => {
	if (ms < 300) return '#0a7a5f'; // snappy
	if (ms < 1000) return '#a66a00'; // noticeable
	return '#c0392b'; // slow
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const pill = (background: string): string =>
	`background:${background};color:#fff;padding:1px 7px;border-radius:999px;font-weight:700;font-size:11px;letter-spacing:.3px`;

const LABEL = 'color:#8a8a8a;font-weight:600';
const PATH = 'color:hsl(190,72%,45%);font-weight:700;font-size:12px';
const GROUP = 'color:#6b7280;font-weight:700';
const GROUP_ERROR = 'color:#c0392b;font-weight:700';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Strip BFF/version prefixes → the readable `feature/action` path for the header (e.g. `projects/all`). */
const cleanPath = (url: string): string => {
	let path = url;
	try {
		path = new URL(url, 'http://x').pathname;
	} catch {
		/* relative or malformed — fall back to the raw string */
	}
	return (
		path
			.replace(/^\/api\/bff\//, '')
			.replace(/^api\/v1\//, '')
			.replace(/^\/?api\//, '')
			.replace(/^\/+/, '') || 'root'
	);
};

/** Parse a JSON string body back into an object for a readable console tree; pass through otherwise. */
const expand = (value: unknown): unknown => {
	if (typeof value !== 'string') return value;
	try {
		return JSON.parse(value);
	} catch {
		return value;
	}
};

const notEmpty = (value: unknown): boolean => value !== undefined && value !== null && value !== '';
const hasKeys = (headers?: Record<string, string>): boolean => !!headers && Object.keys(headers).length > 0;

// ─── Render ───────────────────────────────────────────────────────────────────

export const logHttp = (entry: HttpLogEntry): void => {
	const method = entry.method.toUpperCase();
	const path = cleanPath(entry.url);
	const statusText = entry.status === 0 ? 'ERR' : String(entry.status);
	const duration = `${Math.round(entry.durationMs)}ms`;
	const failed = !!entry.error || !entry.ok;

	console.groupCollapsed(
		`%c${method}%c %c${path}%c %c${statusText}%c ${duration}`,
		pill(methodColor(method)),
		'',
		PATH,
		'',
		pill(statusColor(entry.status)),
		`color:${durationColor(entry.durationMs)};font-weight:700`,
	);

	// ─── Request ───────────────────────────────────────────────
	console.groupCollapsed('%c📤 Request', GROUP);
	console.log('%cURL    ', LABEL, entry.url);
	const requestBody = expand(entry.requestBody);
	if (notEmpty(requestBody)) console.log('%cbody   ', LABEL, requestBody);
	if (hasKeys(entry.requestHeaders)) console.log('%cheaders', LABEL, entry.requestHeaders);
	console.groupEnd();

	// ─── Response / Error ──────────────────────────────────────
	if (entry.error) {
		console.groupCollapsed('%c❌ Error', GROUP_ERROR);
		console.log('%cdetail ', 'color:#c0392b;font-weight:600', entry.error);
		console.groupEnd();
	} else {
		console.groupCollapsed('%c📥 Response', failed ? GROUP_ERROR : GROUP);
		const body = entry.responseBody;
		// Read the wrapper through the envelope contract instead of re-guessing its field names here — a
		// project that points `envelope` at another preset would otherwise get a dev log full of blanks.
		const message = envelope.message(body);
		const code = envelope.code(body);
		if (message) console.log('%cmessage', LABEL, message);
		if (code !== undefined) console.log('%ccode   ', LABEL, code);
		console.log('%cpayload', LABEL, envelope.unwrap(body));
		if (hasKeys(entry.responseHeaders)) console.log('%cheaders', LABEL, entry.responseHeaders);
		console.groupEnd();
	}

	console.groupEnd();
};

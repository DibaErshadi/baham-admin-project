import 'server-only';

const parseNonNegativeInt = (raw: string | undefined, fallback: number): number => {
	if (raw === undefined || raw.trim() === '') return fallback;
	const parsed = Number(raw);
	return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
};

export const SESSION_COOKIE = process.env.SESSION_COOKIE?.trim() || 'baham_session';

const backendApiUrl = (process.env.BACKEND_API_URL ?? '').replace(/\/+$/, '');
const sessionSecret = process.env.SESSION_SECRET ?? '';

export const serverConfig = {
	get backendApiUrl(): string {
		if (!backendApiUrl) throw new Error('BACKEND_API_URL is required to reach the backend through the BFF.');
		return backendApiUrl;
	},
	get sessionSecret(): string {
		if (!sessionSecret) throw new Error('SESSION_SECRET is required to seal server sessions.');
		return sessionSecret;
	},
	/** Enable via `SECURE_COOKIE=true` once deployed on verified HTTPS. */
	secureCookie: process.env.SECURE_COOKIE === 'true',
	sessionTtlMs: 24 * 60 * 60 * 1000,
	backendFetchTimeoutMs: 15_000,
	backendUploadTimeoutMs: 180_000,
	loginRateLimit: 5,
	loginRateWindowMs: 60_000,
	/** Reverse proxies in front of this app appending `x-forwarded-for` (0 ignores proxy headers). */
	trustedProxyHops: parseNonNegativeInt(process.env.TRUSTED_PROXY_HOPS, 1),
} as const;

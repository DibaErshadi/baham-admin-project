/** Minimal in-memory fixed-window rate limiter (single-instance deployments). */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const SWEEP_INTERVAL_MS = 60_000;
let lastSweptAt = 0;

const sweepExpired = (now: number): void => {
	if (now - lastSweptAt < SWEEP_INTERVAL_MS) return;
	lastSweptAt = now;

	for (const [key, bucket] of buckets) {
		if (bucket.resetAt <= now) buckets.delete(key);
	}
};

export type RateLimitResult = { ok: boolean; retryAfter: number };

export const checkRateLimit = (key: string, limit: number, windowMs: number): RateLimitResult => {
	const now = Date.now();
	sweepExpired(now);
	const bucket = buckets.get(key);

	if (!bucket || bucket.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + windowMs });
		return { ok: true, retryAfter: 0 };
	}

	bucket.count += 1;
	if (bucket.count > limit) {
		return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) };
	}

	return { ok: true, retryAfter: 0 };
};

/**
 * Extracts client IP from the right side of `x-forwarded-for` using `trustedHops`.
 * Chains shorter than `trustedHops` (or `trustedHops < 1`) collapse to `'unknown'` instead of
 * trusting spoofable headers.
 */
export const clientIp = (request: Request, trustedHops: number): string => {
	if (trustedHops < 1) return 'unknown';

	const chain = (request.headers.get('x-forwarded-for') ?? '')
		.split(',')
		.map((entry) => entry.trim())
		.filter(Boolean);

	if (chain.length < trustedHops) return 'unknown';
	return chain[chain.length - trustedHops] || 'unknown';
};

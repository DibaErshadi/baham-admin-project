import { afterEach, describe, expect, it, vi } from 'vitest';

import { checkRateLimit, clientIp } from '@/app/api/_lib/rate-limit';

const LIMIT = 5;
const WINDOW_MS = 60_000;

// Buckets are module state keyed by the caller's string, so each test uses its own key.
const attempt = (key: string) => checkRateLimit(key, LIMIT, WINDOW_MS);

describe('checkRateLimit', () => {
	afterEach(() => vi.useRealTimers());

	it('allows attempts up to the limit', () => {
		const results = Array.from({ length: LIMIT }, () => attempt('under-limit'));

		expect(results.every((result) => result.ok)).toBe(true);
	});

	it('blocks the attempt after the limit and reports when to retry', () => {
		for (let index = 0; index < LIMIT; index += 1) attempt('over-limit');

		const blocked = attempt('over-limit');

		expect(blocked.ok).toBe(false);
		expect(blocked.retryAfter).toBeGreaterThan(0);
		expect(blocked.retryAfter).toBeLessThanOrEqual(WINDOW_MS / 1000);
	});

	it('opens a fresh window once the previous one expires', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-07-31T10:00:00Z'));
		for (let index = 0; index <= LIMIT; index += 1) attempt('expiring-window');
		expect(attempt('expiring-window').ok).toBe(false);

		vi.setSystemTime(new Date('2026-07-31T10:02:00Z'));

		expect(attempt('expiring-window').ok).toBe(true);
	});
});

describe('clientIp', () => {
	const forwardedRequest = (value: string) =>
		new Request('https://app.test/', { headers: { 'x-forwarded-for': value } });

	it('reads the entry our own proxy appended, ignoring a client-forged prefix', () => {
		// The client sent '10.0.0.1'; the single trusted proxy appended the real peer address after it.
		expect(clientIp(forwardedRequest(' 10.0.0.1 , 203.0.113.5 '), 1)).toBe('203.0.113.5');
	});

	it('counts trusted hops from the right', () => {
		expect(clientIp(forwardedRequest('10.0.0.1, 203.0.113.5, 198.51.100.7'), 2)).toBe('203.0.113.5');
	});

	it('drops a chain shorter than the configured hops instead of trusting it partly', () => {
		expect(clientIp(forwardedRequest('203.0.113.5'), 2)).toBe('unknown');
	});

	it('ignores forwarding headers entirely when no proxy is trusted', () => {
		const request = new Request('https://app.test/', {
			headers: { 'x-forwarded-for': '203.0.113.5', 'x-real-ip': '203.0.113.9' },
		});

		expect(clientIp(request, 0)).toBe('unknown');
	});

	it('ignores x-real-ip when x-forwarded-for is missing or shorter than trusted hops', () => {
		expect(clientIp(new Request('https://app.test/', { headers: { 'x-real-ip': '203.0.113.9' } }), 1)).toBe('unknown');
		expect(clientIp(new Request('https://app.test/'), 1)).toBe('unknown');
	});
});

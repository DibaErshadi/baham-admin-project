import { describe, expect, it } from 'vitest';

import { ApiError } from '@/services/adapters/api-error';
import { getQueryClient } from '@/services/adapters/query-client';

describe('getQueryClient', () => {
	it('retries network and 5xx errors once, but never retries 4xx client errors', () => {
		const client = getQueryClient();
		const retry = client.getDefaultOptions().queries?.retry as (count: number, error: unknown) => boolean;

		expect(retry(0, new ApiError({ status: 400 }))).toBe(false);
		expect(retry(0, new ApiError({ status: 401 }))).toBe(false);
		expect(retry(0, new ApiError({ status: 403 }))).toBe(false);
		expect(retry(0, new ApiError({ status: 404 }))).toBe(false);

		expect(retry(0, new ApiError({ status: 500 }))).toBe(true);
		expect(retry(0, new ApiError({ status: 0, code: 'ERR_NETWORK' }))).toBe(true);
		expect(retry(1, new ApiError({ status: 500 }))).toBe(false);
	});
});

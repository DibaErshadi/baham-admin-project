// @vitest-environment jsdom

import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useApiQuery } from '@/hooks';
import type { adapters } from '@/services';

let queryClient: QueryClient;

const Wrapper = ({ children }: { children: ReactNode }) => (
	<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useApiQuery', () => {
	beforeEach(() => {
		queryClient = new QueryClient({ defaultOptions: { queries: { retry: 0 } } });
	});

	it('runs a bound endpoint with params and returns data', async () => {
		const request = vi.fn(async ({ id }: { id: number }) => ({ id, name: 'item' }));
		const endpoint: adapters.QueryEndpoint<{ id: number }, { id: number; name: string }> = {
			kind: 'query',
			request,
			query: (params) => ({ queryKey: ['test', 'get', params], queryFn: () => request(params) }),
			key: (params) => (params ? ['test', 'get', params] : ['test', 'get']),
		};

		const { result } = renderHook(() => useApiQuery(endpoint, { id: 5 }), { wrapper: Wrapper });

		await waitFor(() => expect(result.current.isSuccess).toBe(true));
		expect(request).toHaveBeenCalledWith({ id: 5 });
		expect(result.current.data).toEqual({ id: 5, name: 'item' });
	});

	it('accepts a pre-built QueryDescriptor and forwards failToast meta', async () => {
		const descriptor: adapters.QueryDescriptor<string> = {
			queryKey: ['test', 'descriptor'],
			queryFn: async () => 'ok',
		};

		const { result } = renderHook(() => useApiQuery(descriptor, { failToast: false }), { wrapper: Wrapper });

		await waitFor(() => expect(result.current.isSuccess).toBe(true));
		expect(result.current.data).toBe('ok');
		const query = queryClient.getQueryCache().find({ queryKey: ['test', 'descriptor'] });
		expect(query?.meta).toMatchObject({ failToast: false });
	});
});

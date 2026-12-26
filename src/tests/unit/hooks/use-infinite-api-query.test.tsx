// @vitest-environment jsdom

import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useInfiniteApiQuery } from '@/hooks';
import type { adapters } from '@/services';

type Params = { from: number; size: number };
type Page = { items: string[]; total: number };

const PAGE_SIZE = 2;
const ALL = ['a', 'b', 'c', 'd', 'e'];

const makeEndpoint = (request: (params: Params) => Promise<Page>): adapters.QueryEndpoint<Params, Page> =>
	({
		kind: 'query',
		request,
		query: (params: Params) => ({ queryKey: ['example', 'fetch', params], queryFn: () => request(params) }),
		key: (params?: Params) => (params === undefined ? ['example', 'fetch'] : ['example', 'fetch', params]),
	}) as unknown as adapters.QueryEndpoint<Params, Page>;

let queryClient: QueryClient;

const Wrapper = ({ children }: { children: ReactNode }) => (
	<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useInfiniteApiQuery', () => {
	beforeEach(() => {
		queryClient = new QueryClient({ defaultOptions: { queries: { retry: 0 } } });
	});

	it('walks pages by handing the endpoint the next params object', async () => {
		const request = vi.fn(async ({ from, size }: Params) => ({
			items: ALL.slice(from - 1, from - 1 + size),
			total: ALL.length,
		}));

		const endpoint = makeEndpoint(request);

		const { result } = renderHook(
			() =>
				useInfiniteApiQuery(
					endpoint,
					{ from: 1, size: PAGE_SIZE },
					{
						getNextPageParam: (lastPage, allPages) => {
							const loaded = allPages.reduce((count, page) => count + page.items.length, 0);
							return loaded < lastPage.total ? { from: loaded + 1, size: PAGE_SIZE } : undefined;
						},
					},
				),
			{ wrapper: Wrapper },
		);

		await waitFor(() => expect(result.current.isSuccess).toBe(true));

		expect(request).toHaveBeenCalledExactlyOnceWith({ from: 1, size: PAGE_SIZE });
		expect(result.current.hasNextPage).toBe(true);

		await act(() => result.current.fetchNextPage().then(() => undefined));

		expect(request).toHaveBeenLastCalledWith({ from: 3, size: PAGE_SIZE });

		const cached = queryClient.getQueryData<{ pages: Page[] }>([
			'example',
			'fetch',
			{ from: 1, size: PAGE_SIZE },
			'infinite',
		]);

		expect(cached?.pages.flatMap((page) => page.items)).toEqual(['a', 'b', 'c', 'd']);
	});

	it('keys the accumulated pages apart from the paged read', async () => {
		const request = vi.fn(async () => ({ items: ALL, total: ALL.length }));
		const endpoint = makeEndpoint(request);

		const { result } = renderHook(
			() => useInfiniteApiQuery(endpoint, { from: 1, size: PAGE_SIZE }, { getNextPageParam: () => undefined }),
			{ wrapper: Wrapper },
		);

		await waitFor(() => expect(result.current.isSuccess).toBe(true));

		const keys = queryClient
			.getQueryCache()
			.getAll()
			.map((query) => query.queryKey);

		expect(keys).toEqual([['example', 'fetch', { from: 1, size: PAGE_SIZE }, 'infinite']]);
		expect(queryClient.getQueryCache().findAll({ queryKey: ['example', 'fetch'] })).toHaveLength(1);
	});
});

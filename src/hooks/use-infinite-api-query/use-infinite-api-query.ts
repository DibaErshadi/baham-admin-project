import type { InfiniteData, QueryKey, UseInfiniteQueryOptions, UseInfiniteQueryResult } from '@tanstack/react-query';
import { useInfiniteQuery } from '@tanstack/react-query';

import type { adapters } from '@/services';

// Paged reads — `useApiQuery`'s sibling for a list that grows instead of jumping between pages.
// `useInfiniteApiQuery(API.X.list, { from: 1, size: 20 }, { getNextPageParam })`
// The page cursor **is** the endpoint's own params object, so nothing here has to know whether the
// backend pages by offset, page number or token — `getNextPageParam` returns the params of the next
// page, or `undefined` when there is no next page.

export type ApiInfiniteQueryOptions<TParams, TData> = Omit<
	UseInfiniteQueryOptions<TData, Error, InfiniteData<TData, TParams>, QueryKey, TParams>,
	'queryKey' | 'queryFn' | 'initialPageParam'
> & {
	failToast?: boolean;
};

export function useInfiniteApiQuery<TParams, TData>(
	endpoint: adapters.QueryEndpoint<TParams, TData>,
	firstPageParams: TParams,
	options: ApiInfiniteQueryOptions<TParams, TData>,
): UseInfiniteQueryResult<InfiniteData<TData, TParams>, Error> {
	const { failToast, meta, ...rest } = options;

	// `request` is typed as a tuple-spread so a `void`-params endpoint stays callable with no argument;
	// the page cursor is always present here, so the single-argument view of it is the accurate one.
	const request = endpoint.request as (params: TParams) => Promise<TData>;

	return useInfiniteQuery<TData, Error, InfiniteData<TData, TParams>, QueryKey, TParams>({
		// Suffixed so the accumulated pages never share a cache entry with the single-page `useApiQuery`
		// read of the same endpoint. `endpoint.key()` still prefix-matches both, so one `invalidate`
		// covers the pair.
		queryKey: [...endpoint.key(firstPageParams), 'infinite'],
		// The context's `pageParam` widens to `unknown` once the options object is spread into, so the
		// declared `TPageParam` is reasserted here rather than left to inference.
		queryFn: ({ pageParam }) => request(pageParam as TParams),
		initialPageParam: firstPageParams,
		...rest,
		meta: { ...meta, failToast },
	});
}

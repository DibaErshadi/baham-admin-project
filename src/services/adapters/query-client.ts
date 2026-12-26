import { QueryCache, QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { ApiError, resolveErrorMessage } from './api-error';

const shouldRetryQuery = (failureCount: number, error: unknown): boolean => {
	if (failureCount >= 1) return false;
	if (error instanceof ApiError) return error.status === 0 || error.status >= 500;
	return true;
};

const makeQueryClient = () =>
	new QueryClient({
		queryCache: new QueryCache({
			onError: (error, query) => {
				if (query.meta?.failToast === false) return;
				toast.error(resolveErrorMessage(error));
			},
		}),
		defaultOptions: {
			queries: { staleTime: 30_000, gcTime: 5 * 60_000, retry: shouldRetryQuery, refetchOnWindowFocus: false },
			mutations: { retry: 0 },
		},
	});

let browserQueryClient: QueryClient | undefined;

// Next App Router pattern: a fresh client on the server (no cross-request leak), a singleton in the browser.
export const getQueryClient = (): QueryClient => {
	if (typeof window === 'undefined') return makeQueryClient();
	if (!browserQueryClient) browserQueryClient = makeQueryClient();
	return browserQueryClient;
};

// @vitest-environment jsdom

import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useApiMutation } from '@/hooks';

let queryClient: QueryClient;

const Wrapper = ({ children }: { children: ReactNode }) => (
	<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

describe('useApiMutation', () => {
	beforeEach(() => {
		queryClient = new QueryClient({ defaultOptions: { mutations: { retry: 0 }, queries: { retry: 0 } } });
	});

	it('invalidates on the provider client', async () => {
		const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
		const save = vi.fn(async (params: { name: string }) => ({ id: 1, ...params }));

		const { result } = renderHook(() => useApiMutation(save), { wrapper: Wrapper });

		act(() => result.current.call({ name: 'ali' }, { invalidate: [['example', 'fetch']] }));

		await waitFor(() => expect(result.current.isSuccess).toBe(true));
		expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['example', 'fetch'] });
	});

	it('callAsync resolves with the payload so a caller can sequence after the write', async () => {
		const save = vi.fn(async (params: { name: string }) => ({ id: 7, ...params }));
		const { result } = renderHook(() => useApiMutation(save), { wrapper: Wrapper });

		const onOk = vi.fn();
		const data = await act(() => result.current.callAsync({ name: 'ali' }, { onOk }));

		expect(data).toEqual({ id: 7, name: 'ali' });
		expect(onOk).toHaveBeenCalledExactlyOnceWith({ id: 7, name: 'ali' });
	});

	it('exposes the error rather than swallowing it', async () => {
		const failure = Object.assign(new Error('boom'), { status: 500 });
		const save = vi.fn(async () => {
			throw failure;
		});

		const { result } = renderHook(() => useApiMutation(save), { wrapper: Wrapper });

		act(() => result.current.call(undefined, { failToast: false }));

		await waitFor(() => expect(result.current.isError).toBe(true));
		expect(result.current.error).toBe(failure);
	});
});

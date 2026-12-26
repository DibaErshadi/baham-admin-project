import type { QueryKey } from '@tanstack/react-query';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { adapters } from '@/services';

// Writes (the single write primitive) — bind a mutation endpoint, then call it with params + options:
//   const create = useApiMutation(API.X.create);
//   create.call(payload, { onOk, successToast: true, invalidate: [API.X.list.key()] });   // create.isLoading
//   await create.callAsync(payload, { … });   // same options, awaitable, rejects on failure
// A plain `(params) => Promise<T>` is also accepted as an escape hatch for non-endpoint writes. The
// generic infers over a union (e.g. `isOn ? API.X.activate : API.X.deactivate`), so a toggle works too.
export type ApiMutationCallOptions<TData> = {
	onOk?: (data: TData) => void;
	onError?: (error: adapters.ApiError) => void;
	successToast?: boolean | string;
	failToast?: boolean;
	invalidate?: QueryKey[];
};

type AnyMutator =
	| { kind: 'mutation'; request: (params: never) => Promise<unknown> }
	| ((params: never) => Promise<unknown>);
type MutatorParams<M> =
	M extends adapters.MutationEndpoint<infer P, unknown>
		? P
		: M extends (params: infer P) => Promise<unknown>
			? P
			: never;
type MutatorData<M> = M extends { request: (params: never) => Promise<infer D> }
	? D
	: M extends (params: never) => Promise<infer D>
		? D
		: never;

export function useApiMutation<M extends AnyMutator>(mutator: M) {
	type TParams = MutatorParams<M>;
	type TData = MutatorData<M>;

	// Read from context rather than `adapters.getQueryClient()`: in the browser they are the same
	// singleton today, but only this one follows the provider the component actually sits under, which
	// is what a test wrapper (and any future per-subtree client) depends on.
	const queryClient = useQueryClient();

	const run = (typeof mutator === 'function' ? mutator : mutator.request) as (params: TParams) => Promise<TData>;
	const mutation = useMutation<TData, adapters.ApiError, TParams>({ mutationFn: (params) => run(params) });

	const buildHandlers = (options: ApiMutationCallOptions<TData>) => ({
		onSuccess: (data: TData) => {
			if (options.invalidate?.length) {
				options.invalidate.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
			}
			if (options.successToast) {
				toast.success(typeof options.successToast === 'string' ? options.successToast : 'عملیات با موفقیت انجام شد');
			}
			options.onOk?.(data);
		},
		onError: (error: adapters.ApiError) => {
			if (options.failToast !== false) toast.error(adapters.resolveErrorMessage(error));
			options.onError?.(error);
		},
	});

	const call = (params: TParams, options: ApiMutationCallOptions<TData> = {}) =>
		mutation.mutate(params, buildHandlers(options));

	// Same behaviour as `call`, but the promise is handed back so a caller can sequence work after the
	// write. It rejects on failure — the toast still fires, so the caller only needs a `catch` when it
	// has its own follow-up to abandon.
	const callAsync = (params: TParams, options: ApiMutationCallOptions<TData> = {}) =>
		mutation.mutateAsync(params, buildHandlers(options));

	return {
		call,
		callAsync,
		mutate: mutation.mutate,
		mutateAsync: mutation.mutateAsync,
		isLoading: mutation.isPending,
		isPending: mutation.isPending,
		isSuccess: mutation.isSuccess,
		isError: mutation.isError,
		error: mutation.error,
		data: mutation.data,
		reset: mutation.reset,
	};
}

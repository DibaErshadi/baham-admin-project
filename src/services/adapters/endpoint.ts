import type { QueryKey } from '@tanstack/react-query';

import type { DownloadResult } from './http-client';
import { httpClient } from './http-client';

// Resource/Endpoint descriptor layer — declare each endpoint ONCE (method, url, params, result, kind),
// and the http call, the queryKey, and the query descriptor are all derived from that single source.
// React stays out of this layer; the `useApiQuery`/`useApiMutation` hooks bind these for components.

// ─── Types ──────────────────────────────────────────────────────────────────

// The four real HTTP verbs plus upload/download markers. `upload` is a POST multipart write;
// `download` skips JSON envelope unwrap for binary responses (`download` = GET, `downloadPost` = POST JSON).
type Method = 'get' | 'post' | 'put' | 'patch' | 'delete' | 'upload' | 'download' | 'downloadPost';

// Which verbs carry their params in the query string instead of a JSON body. `get`/`delete` follow the
// REST convention that neither has a body; the rest send one. A REST backend therefore needs no
// transport change — `mutation<{ id: number }, T>('v1/users/:id', 'delete')` already resolves.
const SEARCH_METHODS: ReadonlySet<Method> = new Set(['get', 'delete', 'download']);

// `void` params → the endpoint is callable with no argument; otherwise the params object is required.
// biome-ignore lint/suspicious/noConfusingVoidType: `void` is the endpoint DSL's intentional no-params sentinel.
type ParamArgs<TParams> = [TParams] extends [void] ? [] : [params: TParams];

export type QueryDescriptor<TData> = { queryKey: QueryKey; queryFn: () => Promise<TData> };

export type QueryEndpoint<TParams, TData> = {
	kind: 'query';
	// Raw call (non-React: zustand actions, prefetch). `request(params)` → unwrapped payload `T`.
	request: (...args: ParamArgs<TParams>) => Promise<TData>;
	// `{ queryKey, queryFn }` for `useApiQuery`. Key = [namespace, action, params?] (TanStack hashes the object).
	query: (...args: ParamArgs<TParams>) => QueryDescriptor<TData>;
	// Invalidation key. `key()` → [namespace, action] (all variants); `key(params)` → one variant.
	key: (params?: TParams) => QueryKey;
};

export type MutationEndpoint<TParams, TData> = {
	kind: 'mutation';
	request: (...args: ParamArgs<TParams>) => Promise<TData>;
};

export type AnyEndpoint = QueryEndpoint<unknown, unknown> | MutationEndpoint<unknown, unknown>;

// Params/result extractors — let consumers type a payload from the endpoint (`EndpointParams<typeof API.X.create>`).
export type EndpointParams<E> = E extends { request: (...args: infer A) => unknown } ? A[0] : never;
export type EndpointData<E> = E extends { request: (...args: never) => Promise<infer D> } ? D : never;

// Raw definition — declared per feature in `endpoints.ts`, not yet bound to a namespace.
type EndpointDef<TKind extends 'query' | 'mutation', TParams, TData> = {
	kind: TKind;
	method: Method;
	url: string;
	// phantom type carriers — never read at runtime
	_params?: TParams;
	_data?: TData;
};

// ─── Definition builders ──────────────────────────────────────────────────────

export const query = <TParams = void, TData = unknown>(
	url: string,
	method: Method = 'post',
): EndpointDef<'query', TParams, TData> => ({ kind: 'query', method, url });

export const mutation = <TParams = void, TData = unknown>(
	url: string,
	method: Method = 'post',
): EndpointDef<'mutation', TParams, TData> => ({ kind: 'mutation', method, url });

/**
 * File read. Declared as a mutation because it is an action with a side effect and must never be
 * cached or re-run on focus — a file export/attachment is not a query result. Resolves `{ blob, filename }`.
 * Pass `'post'` for JSON-body binary endpoints (e.g. `api/v1/console/kyc-files/get`, `ticket-files/get`).
 */
export const download = <TParams = void>(
	url: string,
	method: 'get' | 'post' = 'get',
): EndpointDef<'mutation', TParams, DownloadResult> => ({
	kind: 'mutation',
	method: method === 'post' ? 'downloadPost' : 'download',
	url,
});

// Multipart write. Params stay an ordinary object (`{ file }`); the transport turns it into the form
// body, so no consumer builds a `FormData` by hand.
export const upload = <TParams = void, TData = unknown>(url: string): EndpointDef<'mutation', TParams, TData> => ({
	kind: 'mutation',
	method: 'upload',
	url,
});

// ─── Resource builder ─────────────────────────────────────────────────────────

type Built<T> =
	T extends EndpointDef<'query', infer P, infer D>
		? QueryEndpoint<P, D>
		: T extends EndpointDef<'mutation', infer P, infer D>
			? MutationEndpoint<P, D>
			: never;

type Resource<TMap> = { [K in keyof TMap]: Built<TMap[K]> } & { keys: () => readonly [string] };

// Report routes are the one backend family that carries identity in the path (`reports/:appId/events/:eventName`).
// The placeholder is filled from the same params object, and the keys it consumed are dropped so they are not
// repeated in the query string / JSON body. A url without `:` is untouched, so every existing endpoint is unaffected.
const PATH_PARAM_PATTERN = /:([A-Za-z][A-Za-z0-9_]*)/g;

const withPathParams = (url: string, params?: unknown): { url: string; params?: unknown } => {
	if (!url.includes(':')) return { url, params };
	if (!params || typeof params !== 'object') return { url, params };

	const record = params as Record<string, unknown>;
	const consumed = new Set<string>();
	const resolved = url.replace(PATH_PARAM_PATTERN, (placeholder, key: string) => {
		const value = record[key];
		if (value === undefined || value === null || value === '') return placeholder;
		consumed.add(key);
		return encodeURIComponent(String(value));
	});

	if (!consumed.size) return { url: resolved, params };

	const rest: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(record)) {
		if (!consumed.has(key)) rest[key] = value;
	}

	return { url: resolved, params: rest };
};

// GET has no body, so its params are serialized into the query string (POST keeps sending them as JSON).
const withSearch = (url: string, params?: unknown): string => {
	if (!params || typeof params !== 'object') return url;

	const search = new URLSearchParams();
	for (const [key, value] of Object.entries(params as Record<string, unknown>)) {
		if (value === undefined || value === null) continue;
		if (Array.isArray(value)) {
			for (const item of value) {
				if (item !== undefined && item !== null) search.append(key, String(item));
			}
		} else {
			search.append(key, String(value));
		}
	}

	const queryString = search.toString();
	if (!queryString) return url;
	return `${url}${url.includes('?') ? '&' : '?'}${queryString}`;
};

export function createResource<TMap extends Record<string, EndpointDef<'query' | 'mutation', unknown, unknown>>>(
	namespace: string,
	map: TMap,
): Resource<TMap> {
	const endpoints: Record<string, AnyEndpoint> = {};

	for (const action of Object.keys(map)) {
		const def = map[action];
		if (!def) continue;
		const base = [namespace, action] as const;
		const request = (params?: unknown) => {
			const resolved = withPathParams(def.url, params);
			const url = SEARCH_METHODS.has(def.method) ? withSearch(resolved.url, resolved.params) : resolved.url;

			switch (def.method) {
				case 'get':
					return httpClient.get<unknown>(url);
				// A file body skips the envelope unwrap that would throw on binary/CSV responses.
				case 'download':
					return httpClient.download(url);
				case 'downloadPost':
					return httpClient.download(url, { method: 'POST', data: resolved.params });
				case 'upload':
					return httpClient.upload<unknown>(url, resolved.params);
				case 'delete':
					return httpClient.delete<unknown>(url);
				case 'put':
					return httpClient.put<unknown>(url, resolved.params);
				case 'patch':
					return httpClient.patch<unknown>(url, resolved.params);
				default:
					return httpClient.post<unknown>(url, resolved.params);
			}
		};
		const buildKey = (params?: unknown): QueryKey => (params === undefined ? base : [...base, params]);

		endpoints[action] =
			def.kind === 'query'
				? {
						kind: 'query',
						request,
						query: (params?: unknown) => ({ queryKey: buildKey(params), queryFn: () => request(params) }),
						key: buildKey,
					}
				: { kind: 'mutation', request };
	}

	return { ...endpoints, keys: () => [namespace] as const } as Resource<TMap>;
}

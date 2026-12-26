'use client';

import { useCallback, useMemo } from 'react';

import { useRoutes } from '../use-routes/use-routes';

type ParamValue = string | number | null;

type UseQueryParamStateOptions = {
	scroll?: boolean;
	/** Defaults to `replace`: a filter that moves on every keystroke should not stack history entries. */
	history?: 'push' | 'replace';
};

interface UseQueryParamStateReturn<T> {
	values: T;
	/** Merge a partial change. A value back at its default is dropped from the URL, not written to it. */
	set: (patch: Partial<T>) => void;
	/** Drop every key this hook owns; keys it does not own are left alone. */
	reset: () => void;
}

/**
 * State that lives in the query string — for a filter that has to survive a reload and be shareable
 * as a link.
 *
 * This is the *alternative* to the store-held filter, not a replacement for it: the default pattern in
 * this codebase keeps the committed filter in a Zustand scope (see `.claude/architecture.md` § Data
 * flow), which is right whenever the filter is incidental UI state. Reach for this one only when the
 * URL is genuinely part of the feature. Mixing both for the same filter gives it two owners.
 *
 * The value type is read off `defaults`, so a numeric default parses back as a number and a bad value
 * in a hand-edited URL falls back rather than reaching the query as `NaN`.
 */
function useQueryParamState<T extends Record<string, ParamValue>>(
	defaults: T,
	options: UseQueryParamStateOptions = {},
): UseQueryParamStateReturn<T> {
	const { scroll, history = 'replace' } = options;
	const { searchParams, updateQuery } = useRoutes();

	const keys = Object.keys(defaults) as (keyof T & string)[];
	// `defaults` is nearly always an inline object literal, so its identity is worthless as a dependency
	// — the key list plus the serialized values is what actually decides the result.
	const defaultsKey = keys.map((key) => `${key}=${String(defaults[key])}`).join('&');
	const searchKey = searchParams?.toString() ?? '';

	const values = useMemo(() => {
		const parsed = {} as T;

		for (const key of keys) {
			const fallback = defaults[key] as ParamValue;
			const raw = searchParams?.get(key) ?? null;

			if (raw === null || raw === '') {
				parsed[key] = fallback as T[typeof key];
				continue;
			}

			if (typeof fallback === 'number') {
				const numeric = Number(raw);
				parsed[key] = (Number.isFinite(numeric) ? numeric : fallback) as T[typeof key];
				continue;
			}

			parsed[key] = raw as T[typeof key];
		}

		return parsed;
	}, [defaultsKey, searchKey]);

	const set = useCallback(
		(patch: Partial<T>) => {
			const next = { ...values, ...patch };
			const queryPatch: Record<string, string | number | null> = {};

			for (const key of keys) {
				const value = next[key] as ParamValue;
				// A value sitting at its default carries no information, so it is dropped instead of written.
				queryPatch[key] = value === null || Object.is(value, defaults[key]) ? null : value;
			}

			updateQuery(queryPatch, { scroll, replace: history === 'replace' });
		},
		[values, defaultsKey, updateQuery, scroll, history],
	);

	const reset = useCallback(() => {
		const queryPatch: Record<string, null> = {};
		for (const key of keys) queryPatch[key] = null;

		updateQuery(queryPatch, { scroll, replace: history === 'replace' });
	}, [defaultsKey, updateQuery, scroll, history]);

	return useMemo(() => ({ values, set, reset }), [values, set, reset]);
}

export type { ParamValue, UseQueryParamStateOptions, UseQueryParamStateReturn };
export { useQueryParamState };

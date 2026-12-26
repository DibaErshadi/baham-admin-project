'use client';

import type { ReadonlyURLSearchParams } from 'next/navigation';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo } from 'react';

type AppRouter = ReturnType<typeof useRouter>;

type QueryPatch = Record<string, string | number | null>;

type NavigateOptions = {
	scroll?: boolean;
	/** `replace` keeps Back meaningful when the query changes on every keystroke. */
	replace?: boolean;
};

interface UseRoutesReturn {
	router: AppRouter;
	pathname: string;
	searchParams: ReadonlyURLSearchParams;
	/** Set and drop query keys in **one** navigation — a `null` value drops the key. */
	updateQuery: (patch: QueryPatch, options?: NavigateOptions) => void;
	/** Set/overwrite query keys, keeping the rest of the current query string. */
	insertQuery: (query: Record<string, string | number>, scroll?: boolean) => void;
	/** Drop query keys, keeping the rest. */
	removeQuery: (names: string[], scroll?: boolean) => void;
}

/**
 * App-Router wrapper with query-string helpers.
 *
 * `router` is handed back as-is rather than spread: spreading detaches the methods from the instance
 * they belong to and hands every consumer a fresh object each render, which quietly defeats any
 * `useMemo`/`useEffect` downstream that depends on it.
 *
 * Note that `useSearchParams` opts the subtree out of static rendering, so a route consuming this hook
 * needs a `<Suspense>` boundary above it or the whole page turns dynamic — check the route table in
 * `pnpm build` (`○` vs `ƒ`) after wiring it into a page.
 */
function useRoutes(): UseRoutesReturn {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();

	// Keyed on the serialized query, not on the params object: what the helpers below read is the value,
	// and depending on the identity would hand every consumer a fresh object whenever Next hands back a
	// new instance for an unchanged query.
	const searchKey = searchParams?.toString() ?? '';

	// The single place that builds a query string. `insertQuery`/`removeQuery` delegate here so that a
	// mixed change (set two keys, drop a third) stays one navigation instead of two.
	const updateQuery = useCallback(
		(patch: QueryPatch, { scroll, replace }: NavigateOptions = {}) => {
			const params = new URLSearchParams(searchKey);

			Object.entries(patch).forEach(([name, value]) => {
				if (value === null) params.delete(name);
				else params.set(name, String(value));
			});

			const queryString = params.toString();
			const href = queryString ? `${pathname}?${queryString}` : pathname;

			if (replace) router.replace(href, { scroll });
			else router.push(href, { scroll });
		},
		[router, pathname, searchKey],
	);

	const insertQuery = useCallback(
		(query: Record<string, string | number>, scroll?: boolean) => updateQuery(query, { scroll }),
		[updateQuery],
	);

	const removeQuery = useCallback(
		(names: string[], scroll?: boolean) => {
			const patch: QueryPatch = {};
			for (const name of names) patch[name] = null;
			updateQuery(patch, { scroll });
		},
		[updateQuery],
	);

	return useMemo(
		() => ({ router, pathname, searchParams, updateQuery, insertQuery, removeQuery }),
		[router, pathname, searchKey, updateQuery, insertQuery, removeQuery],
	);
}

export type { NavigateOptions, QueryPatch, UseRoutesReturn };
export { useRoutes };

'use client';

import { useCallback, useSyncExternalStore } from 'react';

type BreakpointName = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

// React reads the snapshot on every render, so the `MediaQueryList` is built once per query string
// rather than per read. The map is module-level because the objects are global anyway.
const mediaQueryLists = new Map<string, MediaQueryList>();

const resolveList = (query: string): MediaQueryList | null => {
	if (!query || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;

	const cached = mediaQueryLists.get(query);
	if (cached) return cached;

	const list = window.matchMedia(query);
	mediaQueryLists.set(query, list);
	return list;
};

const breakpointValues = new Map<BreakpointName, string>();

// The px values live once, in `assets/styles/theme/media.css` as `--breakpoint-*`. Reading them back
// off the computed style keeps that the single home — a copy in TypeScript would drift the first time
// someone retunes the scale in CSS.
const resolveBreakpoint = (name: BreakpointName): string => {
	const cached = breakpointValues.get(name);
	if (cached) return cached;
	if (typeof document === 'undefined') return '';

	const value = getComputedStyle(document.documentElement).getPropertyValue(`--breakpoint-${name}`).trim();
	if (!value) return '';

	breakpointValues.set(name, value);
	return value;
};

/**
 * Matches a CSS media query, SSR-safe.
 *
 * The server snapshot is always `false` — a server render has no viewport, so the honest answer is
 * "not matched" and the real value arrives with hydration rather than as a post-mount flash.
 */
function useMediaQuery(query: string): boolean {
	const subscribe = useCallback(
		(onStoreChange: () => void) => {
			const list = resolveList(query);
			if (!list) return () => {};

			list.addEventListener('change', onStoreChange);
			return () => list.removeEventListener('change', onStoreChange);
		},
		[query],
	);

	const getSnapshot = useCallback(() => resolveList(query)?.matches ?? false, [query]);

	return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/** `true` at the named breakpoint and up — the same direction as the Tailwind variant of that name. */
function useBreakpoint(name: BreakpointName): boolean {
	const subscribe = useCallback(
		(onStoreChange: () => void) => {
			const value = resolveBreakpoint(name);
			const list = value ? resolveList(`(min-width: ${value})`) : null;
			if (!list) return () => {};

			list.addEventListener('change', onStoreChange);
			return () => list.removeEventListener('change', onStoreChange);
		},
		[name],
	);

	const getSnapshot = useCallback(() => {
		const value = resolveBreakpoint(name);
		if (!value) return false;
		return resolveList(`(min-width: ${value})`)?.matches ?? false;
	}, [name]);

	return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

export type { BreakpointName };
export { useBreakpoint, useMediaQuery };

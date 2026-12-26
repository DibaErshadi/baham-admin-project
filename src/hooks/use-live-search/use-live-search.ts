'use client';

import { useEffect, useRef, useState } from 'react';

import { useDebouncedValue } from '../use-debounced-value/use-debounced-value';

type UseLiveSearchOptions = {
	delay?: number;
	/** Called with the settled term — no need to read the state back out to know what to search for. */
	onSearch?: (term: string) => void;
};

interface UseLiveSearchReturn {
	searchTerm: string;
	debouncedTerm: string;
	setSearchTerm: React.Dispatch<React.SetStateAction<string>>;
	/** Search now, without waiting out the delay — an Enter key press. */
	flush: () => void;
	/** Abandon the pending search — a clear button that fires its own empty search. */
	cancel: () => void;
}

/**
 * Debounced search term for an input that is not `SearchInput` (which owns the same behaviour
 * internally, over the same `useDebouncedValue`).
 *
 * `onSearch` fires only on a *change* that settles, never on mount: the previous version scheduled its
 * timer unconditionally, so every consumer issued one search for the empty initial term before the
 * user had typed anything.
 */
function useLiveSearch(value = '', options: UseLiveSearchOptions = {}): UseLiveSearchReturn {
	const { delay = 2000, onSearch } = options;

	const [searchTerm, setSearchTerm] = useState(value);
	const { debounced, flush, cancel } = useDebouncedValue(searchTerm, delay);

	const onSearchRef = useRef(onSearch);
	onSearchRef.current = onSearch;

	// Seeded with the initial term, so the first settle that fires is a real one.
	const lastFiredRef = useRef(debounced);

	useEffect(() => {
		setSearchTerm(value);
	}, [value]);

	useEffect(() => {
		if (Object.is(lastFiredRef.current, debounced)) return;

		lastFiredRef.current = debounced;
		onSearchRef.current?.(debounced);
	}, [debounced]);

	return { searchTerm, debouncedTerm: debounced, setSearchTerm, flush, cancel };
}

export type { UseLiveSearchOptions, UseLiveSearchReturn };
export { useLiveSearch };

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface UseDebouncedValueReturn<T> {
	/** The input value, delayed. Equals `value` while nothing is in flight. */
	debounced: T;
	/** `true` between a change and the moment it lands. */
	isPending: boolean;
	/** Land the pending value now — an Enter key on a search box, say. */
	flush: () => void;
	/** Drop the pending value and keep `debounced` where it is. */
	cancel: () => void;
}

/**
 * The one debounce primitive. `useLiveSearch` and `SearchInput` both build on it — before this they
 * each carried their own copy of the timer/ref dance, with different answers for the mount edge case.
 *
 * Nothing is scheduled while the value is unchanged, so a mount costs no timer and `isPending` starts
 * `false`; a value that changes and changes back inside the delay window settles without a render.
 */
function useDebouncedValue<T>(value: T, delay = 300): UseDebouncedValueReturn<T> {
	const [debounced, setDebounced] = useState<T>(value);
	const [isPending, setIsPending] = useState(false);

	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	// `flush` runs from an event handler, outside the effect that holds the latest value in scope.
	const latestRef = useRef(value);
	latestRef.current = value;

	const clearTimer = useCallback(() => {
		if (!timerRef.current) return;
		clearTimeout(timerRef.current);
		timerRef.current = null;
	}, []);

	useEffect(() => {
		if (Object.is(value, debounced)) {
			setIsPending(false);
			return;
		}

		setIsPending(true);
		timerRef.current = setTimeout(() => {
			timerRef.current = null;
			setDebounced(value);
			setIsPending(false);
		}, delay);

		return clearTimer;
	}, [value, delay, debounced, clearTimer]);

	const flush = useCallback(() => {
		clearTimer();
		setDebounced(latestRef.current);
		setIsPending(false);
	}, [clearTimer]);

	const cancel = useCallback(() => {
		clearTimer();
		setIsPending(false);
	}, [clearTimer]);

	return { debounced, isPending, flush, cancel };
}

export type { UseDebouncedValueReturn };
export { useDebouncedValue };

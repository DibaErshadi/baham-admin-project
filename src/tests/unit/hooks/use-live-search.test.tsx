// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useLiveSearch } from '@/hooks';

describe('useLiveSearch', () => {
	beforeEach(() => vi.useFakeTimers());

	afterEach(() => {
		vi.runOnlyPendingTimers();
		vi.useRealTimers();
	});

	// The previous version scheduled its timer unconditionally, so every consumer fired one search for
	// the empty initial term before the user had typed anything.
	it('does not search on mount', () => {
		const onSearch = vi.fn();
		renderHook(() => useLiveSearch('', { onSearch, delay: 500 }));

		act(() => vi.advanceTimersByTime(2_000));

		expect(onSearch).not.toHaveBeenCalled();
	});

	it('hands the settled term to the callback', () => {
		const onSearch = vi.fn();
		const { result } = renderHook(() => useLiveSearch('', { onSearch, delay: 500 }));

		act(() => result.current.setSearchTerm('ali'));
		expect(onSearch).not.toHaveBeenCalled();

		act(() => vi.advanceTimersByTime(500));

		expect(onSearch).toHaveBeenCalledTimes(1);
		expect(onSearch).toHaveBeenCalledWith('ali');
		expect(result.current.debouncedTerm).toBe('ali');
	});

	it('flush searches immediately and cancel abandons the pending search', () => {
		const onSearch = vi.fn();
		const { result } = renderHook(() => useLiveSearch('', { onSearch, delay: 500 }));

		act(() => result.current.setSearchTerm('ali'));
		act(() => result.current.flush());

		expect(onSearch).toHaveBeenCalledExactlyOnceWith('ali');

		act(() => result.current.setSearchTerm('alireza'));
		act(() => result.current.cancel());
		act(() => vi.advanceTimersByTime(2_000));

		expect(onSearch).toHaveBeenCalledTimes(1);
	});
});

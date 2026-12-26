// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useDebouncedValue } from '@/hooks';

/**
 * The one debounce primitive — `useLiveSearch` and `SearchInput` both sit on it, so the edge cases
 * that used to differ between their hand-rolled copies are pinned here.
 */
describe('useDebouncedValue', () => {
	beforeEach(() => vi.useFakeTimers());

	afterEach(() => {
		vi.runOnlyPendingTimers();
		vi.useRealTimers();
	});

	it('schedules nothing on mount and holds one timer per change', () => {
		const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
			initialProps: { value: 'a' },
		});

		expect(vi.getTimerCount()).toBe(0);
		expect(result.current.debounced).toBe('a');
		expect(result.current.isPending).toBe(false);

		rerender({ value: 'ab' });
		rerender({ value: 'abc' });

		expect(vi.getTimerCount()).toBe(1);
		expect(result.current.isPending).toBe(true);
		expect(result.current.debounced).toBe('a');

		act(() => vi.advanceTimersByTime(300));

		expect(result.current.debounced).toBe('abc');
		expect(result.current.isPending).toBe(false);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('settles without work when the value returns to where it started', () => {
		const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
			initialProps: { value: 'a' },
		});

		rerender({ value: 'ab' });
		rerender({ value: 'a' });

		expect(vi.getTimerCount()).toBe(0);
		expect(result.current.isPending).toBe(false);
		expect(result.current.debounced).toBe('a');
	});

	it('flush lands the pending value now, cancel drops it', () => {
		const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 300), {
			initialProps: { value: 'a' },
		});

		rerender({ value: 'ab' });
		act(() => result.current.flush());

		expect(result.current.debounced).toBe('ab');
		expect(result.current.isPending).toBe(false);
		expect(vi.getTimerCount()).toBe(0);

		rerender({ value: 'abc' });
		act(() => result.current.cancel());

		expect(result.current.debounced).toBe('ab');
		expect(result.current.isPending).toBe(false);
		expect(vi.getTimerCount()).toBe(0);
	});

	it('clears its timer on unmount', () => {
		const { rerender, unmount } = renderHook(({ value }) => useDebouncedValue(value, 300), {
			initialProps: { value: 'a' },
		});

		rerender({ value: 'ab' });
		expect(vi.getTimerCount()).toBe(1);

		unmount();
		expect(vi.getTimerCount()).toBe(0);
	});
});

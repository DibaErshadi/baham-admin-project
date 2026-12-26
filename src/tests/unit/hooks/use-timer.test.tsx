// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useTimer } from '@/hooks';

describe('useTimer', () => {
	beforeEach(() => vi.useFakeTimers());

	afterEach(() => {
		vi.runOnlyPendingTimers();
		vi.useRealTimers();
	});

	it('keeps one interval, uses the latest callback, and cleans up after completion', () => {
		const firstOnEnd = vi.fn();
		const secondOnEnd = vi.fn();
		const { result, rerender, unmount } = renderHook(({ onEnd }) => useTimer(2, true, onEnd), {
			initialProps: { onEnd: firstOnEnd },
		});

		expect(vi.getTimerCount()).toBe(1);
		rerender({ onEnd: secondOnEnd });
		expect(vi.getTimerCount()).toBe(1);

		act(() => vi.advanceTimersByTime(2_000));

		expect(result.current.timer).toBe(0);
		expect(firstOnEnd).not.toHaveBeenCalled();
		expect(secondOnEnd).toHaveBeenCalledTimes(1);
		expect(vi.getTimerCount()).toBe(0);

		unmount();
		expect(vi.getTimerCount()).toBe(0);
	});
});

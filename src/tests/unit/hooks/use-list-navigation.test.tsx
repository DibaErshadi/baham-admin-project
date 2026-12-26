// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useListNavigation } from '@/hooks';

/**
 * This hook is what makes a listbox operable without a mouse, so the contract pinned here is the one
 * the selects, the radio group and the calendar all rely on: arrows never commit a value, disabled
 * entries are skipped rather than landed on, and a list that shrinks under the cursor drops it.
 */
describe('useListNavigation', () => {
	type Options = Parameters<typeof useListNavigation>[0];

	const setup = (options: Partial<Options> = {}) =>
		renderHook((props: Partial<Options>) => useListNavigation({ open: true, itemCount: 4, ...props }), {
			initialProps: options,
		});

	// The hook only reads `key`, the modifier flags and `preventDefault`.
	const press = (result: { current: ReturnType<typeof useListNavigation> }, key: string) => {
		const preventDefault = vi.fn();
		act(() => {
			result.current.keyDownHandler({ key, preventDefault } as unknown as React.KeyboardEvent);
		});
		return preventDefault;
	};

	it('starts unset, so nothing is highlighted before the first keypress', () => {
		const { result } = setup();
		expect(result.current.activeIndex).toBe(-1);
		expect(result.current.activeDescendantId).toBeUndefined();
	});

	it('moves down from nothing to the first item and up from nothing to the last', () => {
		const down = setup();
		press(down.result, 'ArrowDown');
		expect(down.result.current.activeIndex).toBe(0);

		const up = setup();
		press(up.result, 'ArrowUp');
		expect(up.result.current.activeIndex).toBe(3);
	});

	it('wraps past both ends while looping, and stops at them when not', () => {
		const looping = setup();
		press(looping.result, 'End');
		expect(looping.result.current.activeIndex).toBe(3);
		press(looping.result, 'ArrowDown');
		expect(looping.result.current.activeIndex).toBe(0);

		const clamped = setup({ loop: false });
		press(clamped.result, 'End');
		press(clamped.result, 'ArrowDown');
		expect(clamped.result.current.activeIndex).toBe(3);
	});

	it('skips disabled entries instead of landing on them', () => {
		const { result } = setup({ disabledIndexes: [1, 2] });
		press(result, 'ArrowDown');
		expect(result.current.activeIndex).toBe(0);
		press(result, 'ArrowDown');
		expect(result.current.activeIndex).toBe(3);
	});

	it('reverses the arrows for a horizontal list, because the app is RTL', () => {
		const { result } = setup({ orientation: 'horizontal' });
		press(result, 'ArrowLeft');
		expect(result.current.activeIndex).toBe(0);
		press(result, 'ArrowLeft');
		expect(result.current.activeIndex).toBe(1);
		press(result, 'ArrowRight');
		expect(result.current.activeIndex).toBe(0);
	});

	it('commits only on Enter or Space — never on an arrow', () => {
		const onSelect = vi.fn();
		const { result } = setup({ onSelect });

		press(result, 'ArrowDown');
		press(result, 'ArrowDown');
		expect(onSelect).not.toHaveBeenCalled();

		press(result, 'Enter');
		expect(onSelect).toHaveBeenCalledWith(1);

		press(result, ' ');
		expect(onSelect).toHaveBeenCalledTimes(2);
	});

	it('does not commit while nothing is active', () => {
		const onSelect = vi.fn();
		const { result } = setup({ onSelect });
		press(result, 'Enter');
		expect(onSelect).not.toHaveBeenCalled();
	});

	it('closes on Escape', () => {
		const onClose = vi.fn();
		const { result } = setup({ onClose });
		press(result, 'Escape');
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('accumulates typed characters into one query until the buffer expires', () => {
		vi.useFakeTimers();
		const seen: string[] = [];
		const onTypeahead = (query: string) => {
			seen.push(query);
			return query.length;
		};
		const { result } = setup({ itemCount: 6, onTypeahead });

		press(result, 'a');
		press(result, 'b');
		expect(seen).toEqual(['a', 'ab']);

		vi.advanceTimersByTime(600);
		press(result, 'c');
		expect(seen).toEqual(['a', 'ab', 'c']);

		vi.useRealTimers();
	});

	it('ignores a chord, which is a shortcut rather than typing', () => {
		const onTypeahead = vi.fn(() => 2);
		const { result } = setup({ onTypeahead });
		act(() => {
			result.current.keyDownHandler({
				key: 'a',
				ctrlKey: true,
				preventDefault: vi.fn(),
			} as unknown as React.KeyboardEvent);
		});
		expect(onTypeahead).not.toHaveBeenCalled();
	});

	it('is inert while closed', () => {
		const onSelect = vi.fn();
		const { result } = renderHook(() => useListNavigation({ open: false, itemCount: 4, onSelect }));
		press(result, 'ArrowDown');
		expect(result.current.activeIndex).toBe(-1);
	});

	it('drops an active index the list no longer has', () => {
		const { result, rerender } = renderHook(
			(props: { itemCount: number }) => useListNavigation({ open: true, itemCount: props.itemCount }),
			{ initialProps: { itemCount: 4 } },
		);
		press(result, 'End');
		expect(result.current.activeIndex).toBe(3);

		rerender({ itemCount: 2 });
		expect(result.current.activeIndex).toBe(-1);
	});

	it('exposes ids that tie the trigger to the active option', () => {
		const { result } = setup();
		press(result, 'ArrowDown');
		expect(result.current.activeDescendantId).toBe(result.current.getItemId(0));
		expect(result.current.getItemId(0)).toContain(result.current.listId);
	});
});

'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

/**
 * The third piece of a floating list: which item the keyboard is on. `useOverlay` owns dismiss and
 * focus, `useAnchoredPosition` owns geometry, this owns the active index — all three compose over the
 * same surface without wrapping each other.
 *
 * Both selects shipped with no keyboard handling at all, so a listbox was unusable without a mouse.
 * The logic lives here rather than in the components because it is the only part that can be tested:
 * the repo's suite is `renderHook` + jsdom and has no component-render setup.
 *
 * Two activation models exist and the caller picks by *when* it calls `onSelect`:
 * - **listbox** (both selects) — arrows move `activeIndex` only; `Enter`/`Space` commits.
 * - **activation follows focus** (tabs, radio groups) — the caller commits on every index change.
 */

type ListOrientation = 'vertical' | 'horizontal';

type UseListNavigationOptions = {
	/** Every binding below is inert while this is false. */
	open: boolean;
	itemCount: number;
	/** Fired by `Enter`/`Space`. Arrow keys never call it — move `activeIndex` and let the caller decide. */
	onSelect?: (index: number) => void;
	onClose?: () => void;
	disabledIndexes?: number[];
	/** `horizontal` swaps to Left/Right and reverses them, because the app is RTL. */
	orientation?: ListOrientation;
	/** Wrap past the ends. */
	loop?: boolean;
	/** Resolve a typed prefix to an index; returning `null` leaves the active item alone. */
	onTypeahead?: (query: string) => number | null;
};

interface UseListNavigationReturn {
	activeIndex: number;
	setActiveIndex: (index: number) => void;
	/** Spread onto whatever holds focus — the trigger for a combobox, the group for a radio set. */
	keyDownHandler: (event: React.KeyboardEvent) => void;
	/** For `aria-controls` on the trigger and `id` on the list. */
	listId: string;
	getItemId: (index: number) => string;
	/** `undefined` while closed or unset, so the attribute drops out entirely. */
	activeDescendantId: string | undefined;
}

const TYPEAHEAD_RESET_MS = 500;

function useListNavigation({
	open,
	itemCount,
	onSelect,
	onClose,
	disabledIndexes,
	orientation = 'vertical',
	loop = true,
	onTypeahead,
}: UseListNavigationOptions): UseListNavigationReturn {
	const listId = useId();
	const [activeIndex, setActiveIndex] = useState(-1);

	const typeaheadRef = useRef({ query: '', at: 0 });

	// A new identity every render would make the callbacks below unstable for no reason.
	const disabled = useMemo(() => disabledIndexes ?? [], [disabledIndexes]);

	// A filtered list changes length under the cursor, so an index that no longer exists is dropped
	// rather than left pointing past the end.
	useEffect(() => {
		if (!open) setActiveIndex(-1);
		else if (activeIndex >= itemCount) setActiveIndex(-1);
	}, [open, itemCount, activeIndex]);

	const nextEnabled = useCallback(
		(from: number, step: number): number => {
			if (itemCount === 0) return -1;

			let index = from;
			for (let moved = 0; moved < itemCount; moved += 1) {
				index += step;
				if (index < 0 || index >= itemCount) {
					if (!loop) return from >= 0 && from < itemCount ? from : -1;
					index = (index + itemCount) % itemCount;
				}
				if (!disabled.includes(index)) return index;
			}
			return -1;
		},
		[itemCount, loop, disabled],
	);

	const edge = useCallback(
		(fromStart: boolean): number => (fromStart ? nextEnabled(-1, 1) : nextEnabled(itemCount, -1)),
		[nextEnabled, itemCount],
	);

	const keyDownHandler = useCallback(
		(event: React.KeyboardEvent) => {
			if (!open) return;

			const isVertical = orientation === 'vertical';
			// Physical arrows, logical direction: in RTL, Left advances a horizontal list.
			const forward = isVertical ? 'ArrowDown' : 'ArrowLeft';
			const backward = isVertical ? 'ArrowUp' : 'ArrowRight';

			if (event.key === forward || event.key === backward) {
				event.preventDefault();
				const step = event.key === forward ? 1 : -1;
				// From nothing, Down lands on the first item and Up on the last.
				const from = activeIndex === -1 ? (step === 1 ? -1 : itemCount) : activeIndex;
				setActiveIndex(nextEnabled(from, step));
				return;
			}

			if (event.key === 'Home' || event.key === 'End') {
				event.preventDefault();
				setActiveIndex(edge(event.key === 'Home'));
				return;
			}

			if (event.key === 'Enter' || event.key === ' ') {
				if (activeIndex < 0 || disabled.includes(activeIndex)) return;
				event.preventDefault();
				onSelect?.(activeIndex);
				return;
			}

			if (event.key === 'Escape') {
				event.preventDefault();
				onClose?.();
				return;
			}

			// A single printable character — never a chord, which is a shortcut, not typing.
			if (onTypeahead && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
				const now = Date.now();
				const buffer = typeaheadRef.current;
				buffer.query = now - buffer.at > TYPEAHEAD_RESET_MS ? event.key : buffer.query + event.key;
				buffer.at = now;

				const match = onTypeahead(buffer.query);
				if (match !== null && match >= 0 && !disabled.includes(match)) {
					event.preventDefault();
					setActiveIndex(match);
				}
			}
		},
		[open, orientation, activeIndex, itemCount, nextEnabled, edge, disabled, onSelect, onClose, onTypeahead],
	);

	const getItemId = useCallback((index: number) => `${listId}-option-${index}`, [listId]);

	return {
		activeIndex,
		setActiveIndex,
		keyDownHandler,
		listId,
		getItemId,
		activeDescendantId: open && activeIndex >= 0 ? getItemId(activeIndex) : undefined,
	};
}

export type { ListOrientation, UseListNavigationOptions, UseListNavigationReturn };
export { useListNavigation };

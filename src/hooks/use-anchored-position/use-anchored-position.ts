'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

/**
 * The other half of a floating surface: where it sits. `useOverlay` owns dismiss, scroll lock and
 * focus; this owns the geometry. The two compose over the same pair of refs and neither wraps the other.
 *
 * It replaces five hand-rolled positioners (both selects, the row-action menu, the profile menu and the
 * collapsed-rail tooltip) that disagreed on flip, on clamping and on how to express "open upward" —
 * one of them through an inline `transform` that framer overwrote every frame. Nothing here ever emits
 * `transform`; a flipped surface is anchored by its far edge instead, and `transformOrigin` is returned
 * so the caller's animation still grows out of the trigger.
 */

/** Physical, not logical — `left`/`right` are viewport sides and ignore `dir='rtl'`. */
type AnchoredSide = 'top' | 'bottom' | 'left' | 'right';
type AnchoredAlign = 'start' | 'center' | 'end';

type AnchoredPlacement =
	| 'top-left'
	| 'top-center'
	| 'top-right'
	| 'bottom-left'
	| 'bottom-center'
	| 'bottom-right'
	| 'left-top'
	| 'left-center'
	| 'left-bottom'
	| 'right-top'
	| 'right-center'
	| 'right-bottom';

/** `'auto'` measures the surface · `'trigger'` matches the anchor's width · a number is fixed px. */
type AnchoredWidth = 'auto' | 'trigger' | number;

type UseAnchoredPositionOptions<TSurface extends HTMLElement, TTrigger extends HTMLElement> = {
	/** Position only while this is true; the listeners below are inert otherwise. */
	open: boolean;
	/** The refs `useOverlay` returns — the surface is measured, the trigger is the anchor. */
	surfaceRef: React.RefObject<TSurface | null>;
	triggerRef: React.RefObject<TTrigger | null>;
	placement?: AnchoredPlacement;
	width?: AnchoredWidth;
	minWidth?: number;
	/** Preferred cap; still clamped to the space left on the resolved side. */
	maxHeight?: number;
	/** Distance from the anchor. */
	gap?: number;
	/** Minimum distance from every viewport edge. */
	viewportPadding?: number;
	/** Swap to the opposite side when the preferred one cannot hold the surface. */
	flip?: boolean;
	/** Keep the surface inside the viewport on both axes. */
	clamp?: boolean;
	disabled?: boolean;
};

interface UseAnchoredPositionReturn {
	/** Spread onto the surface. Carries `position`, one coordinate per axis, sizing and the origin. */
	style: React.CSSProperties;
	/** Resolved *after* flip — drives the caller's animation direction. */
	side: AnchoredSide;
	align: AnchoredAlign;
	placement: AnchoredPlacement;
	transformOrigin: string;
	/** `false` only until the surface has been measured once. */
	isPositioned: boolean;
	/** Re-measure on demand — for an anchor that changes identity while `open` stays true. */
	update: () => void;
}

// Indexing a `Record` with a key of its own literal union yields `V`, not `V | undefined`, so this
// stays honest under `noUncheckedIndexedAccess` — and a missing placement is a compile error.
const PLACEMENT_PARTS: Record<AnchoredPlacement, { side: AnchoredSide; align: AnchoredAlign }> = {
	'top-left': { side: 'top', align: 'start' },
	'top-center': { side: 'top', align: 'center' },
	'top-right': { side: 'top', align: 'end' },
	'bottom-left': { side: 'bottom', align: 'start' },
	'bottom-center': { side: 'bottom', align: 'center' },
	'bottom-right': { side: 'bottom', align: 'end' },
	'left-top': { side: 'left', align: 'start' },
	'left-center': { side: 'left', align: 'center' },
	'left-bottom': { side: 'left', align: 'end' },
	'right-top': { side: 'right', align: 'start' },
	'right-center': { side: 'right', align: 'center' },
	'right-bottom': { side: 'right', align: 'end' },
};

const OPPOSITE_SIDE: Record<AnchoredSide, AnchoredSide> = {
	top: 'bottom',
	bottom: 'top',
	left: 'right',
	right: 'left',
};

type Position = {
	side: AnchoredSide;
	align: AnchoredAlign;
	top?: number;
	bottom?: number;
	left?: number;
	right?: number;
	width?: number;
	maxHeight?: number;
};

/**
 * `left`/`right` for a `top`/`bottom` surface and `top`/`bottom` for a `left`/`right` one: the axis the
 * surface slides along rather than the one it is pushed off.
 */
const getCrossOffset = (align: AnchoredAlign, anchorStart: number, anchorSize: number, surfaceSize: number) => {
	if (align === 'start') return anchorStart;
	if (align === 'end') return anchorStart + anchorSize - surfaceSize;
	return anchorStart + (anchorSize - surfaceSize) / 2;
};

const clampToViewport = (offset: number, surfaceSize: number, viewportSize: number, padding: number) =>
	Math.min(Math.max(offset, padding), Math.max(padding, viewportSize - surfaceSize - padding));

const getTransformOrigin = (side: AnchoredSide, align: AnchoredAlign): string => {
	const alignToken = align === 'start' ? 'left' : align === 'end' ? 'right' : 'center';
	const blockToken = align === 'start' ? 'top' : align === 'end' ? 'bottom' : 'center';

	if (side === 'top') return `${alignToken} bottom`;
	if (side === 'bottom') return `${alignToken} top`;
	if (side === 'left') return `right ${blockToken}`;
	return `left ${blockToken}`;
};

const isSamePosition = (a: Position | null, b: Position) =>
	a !== null &&
	a.side === b.side &&
	a.align === b.align &&
	a.top === b.top &&
	a.bottom === b.bottom &&
	a.left === b.left &&
	a.right === b.right &&
	a.width === b.width &&
	a.maxHeight === b.maxHeight;

// A `'use client'` component still renders once on the server, where a layout effect cannot run.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function useAnchoredPosition<
	TSurface extends HTMLElement = HTMLDivElement,
	TTrigger extends HTMLElement = HTMLElement,
>({
	open,
	surfaceRef,
	triggerRef,
	placement = 'bottom-left',
	width = 'auto',
	minWidth,
	maxHeight,
	gap = 8,
	viewportPadding = 8,
	flip = true,
	clamp = true,
	disabled = false,
}: UseAnchoredPositionOptions<TSurface, TTrigger>): UseAnchoredPositionReturn {
	// The last position survives `open` going false, so an exit animation plays where the surface is
	// rather than snapping back to the unpositioned corner.
	const [position, setPosition] = useState<Position | null>(null);
	const positionRef = useRef<Position | null>(null);

	const active = open && !disabled;

	const measure = useCallback(() => {
		const surface = surfaceRef.current;
		const trigger = triggerRef.current;
		if (!surface || !trigger) return;

		const anchor = trigger.getBoundingClientRect();
		// `clientWidth/Height` excludes a classic scrollbar, which is not usable space.
		const viewportWidth = document.documentElement.clientWidth;
		const viewportHeight = document.documentElement.clientHeight;

		const parts = PLACEMENT_PARTS[placement];
		const isVertical = parts.side === 'top' || parts.side === 'bottom';

		const measuredWidth = width === 'trigger' ? anchor.width : typeof width === 'number' ? width : surface.offsetWidth;
		const surfaceWidth = Math.max(measuredWidth, minWidth ?? 0);
		const surfaceHeight = surface.offsetHeight;

		const surfaceExtent = isVertical ? surfaceHeight : surfaceWidth;
		const spaceBySide: Record<AnchoredSide, number> = {
			top: anchor.top - gap - viewportPadding,
			bottom: viewportHeight - anchor.bottom - gap - viewportPadding,
			left: anchor.left - gap - viewportPadding,
			right: viewportWidth - anchor.right - gap - viewportPadding,
		};

		let side = parts.side;
		const opposite = OPPOSITE_SIDE[side];
		const requiredExtent = maxHeight !== undefined && isVertical ? Math.min(surfaceExtent, maxHeight) : surfaceExtent;
		if (flip && spaceBySide[side] < requiredExtent && spaceBySide[opposite] > spaceBySide[side]) side = opposite;

		const next: Position = { side, align: parts.align };

		if (width !== 'auto') next.width = surfaceWidth;
		if (maxHeight !== undefined) next.maxHeight = Math.max(0, Math.min(maxHeight, spaceBySide[side]));

		// Anchor the edge nearest the trigger, so a surface that grows after measurement expands away
		// from the anchor instead of sliding across it.
		if (side === 'bottom') next.top = anchor.bottom + gap;
		else if (side === 'top') next.bottom = viewportHeight - anchor.top + gap;
		else if (side === 'right') next.left = anchor.right + gap;
		else next.right = viewportWidth - anchor.left + gap;

		if (isVertical) {
			const rawLeft = getCrossOffset(parts.align, anchor.left, anchor.width, surfaceWidth);
			next.left = clamp ? clampToViewport(rawLeft, surfaceWidth, viewportWidth, viewportPadding) : rawLeft;
		} else {
			const rawTop = getCrossOffset(parts.align, anchor.top, anchor.height, surfaceHeight);
			next.top = clamp ? clampToViewport(rawTop, surfaceHeight, viewportHeight, viewportPadding) : rawTop;
		}

		// With no `maxHeight` to cap it, the main axis is kept inside the viewport by tightening the
		// anchored edge — the surface may then sit closer to the trigger than `gap`, which beats
		// disappearing off-screen.
		if (clamp && next.maxHeight === undefined) {
			if (next.top !== undefined && side !== 'left' && side !== 'right')
				next.top = Math.min(next.top, Math.max(viewportPadding, viewportHeight - surfaceHeight - viewportPadding));
			if (next.bottom !== undefined)
				next.bottom = Math.min(
					next.bottom,
					Math.max(viewportPadding, viewportHeight - surfaceHeight - viewportPadding),
				);
			if (next.left !== undefined && (side === 'left' || side === 'right'))
				next.left = Math.min(next.left, Math.max(viewportPadding, viewportWidth - surfaceWidth - viewportPadding));
			if (next.right !== undefined)
				next.right = Math.min(next.right, Math.max(viewportPadding, viewportWidth - surfaceWidth - viewportPadding));
		}

		if (next.top !== undefined) next.top = Math.max(next.top, viewportPadding);
		if (next.bottom !== undefined) next.bottom = Math.max(next.bottom, viewportPadding);

		// `scroll` fires continuously and the observers below fire on sizes this very update can cause —
		// without the equality gate the two feed each other.
		if (isSamePosition(positionRef.current, next)) return;

		positionRef.current = next;
		setPosition(next);
	}, [surfaceRef, triggerRef, placement, width, minWidth, maxHeight, gap, viewportPadding, flip, clamp]);

	useIsomorphicLayoutEffect(() => {
		if (!active) return;

		measure();

		// Capture phase: this app scrolls `body`, and a select can live inside a scrolling modal.
		const listenerOptions = { capture: true, passive: true } as const;
		window.addEventListener('scroll', measure, listenerOptions);
		window.addEventListener('resize', measure);

		return () => {
			window.removeEventListener('scroll', measure, listenerOptions);
			window.removeEventListener('resize', measure);
		};
	}, [active, measure]);

	useIsomorphicLayoutEffect(() => {
		// Filtering a searchable list changes the surface height without firing scroll or resize, so the
		// flip and the clamp would both go stale. jsdom has no ResizeObserver.
		if (!active || typeof ResizeObserver === 'undefined') return;

		const observer = new ResizeObserver(() => measure());
		if (surfaceRef.current) observer.observe(surfaceRef.current);
		if (triggerRef.current) observer.observe(triggerRef.current);

		return () => observer.disconnect();
	}, [active, measure, surfaceRef, triggerRef]);

	const resolved = position ?? PLACEMENT_PARTS[placement];
	const transformOrigin = getTransformOrigin(resolved.side, resolved.align);

	const style = useMemo<React.CSSProperties>(() => {
		const base: React.CSSProperties = { position: 'fixed', transformOrigin };

		if (!position) return { ...base, top: 0, left: 0, visibility: 'hidden' };

		return {
			...base,
			top: position.top,
			bottom: position.bottom,
			left: position.left,
			right: position.right,
			width: position.width,
			minWidth,
			maxHeight: position.maxHeight,
		};
	}, [position, transformOrigin, minWidth]);

	return {
		style,
		side: resolved.side,
		align: resolved.align,
		placement,
		transformOrigin,
		isPositioned: position !== null,
		update: measure,
	};
}

export type {
	AnchoredAlign,
	AnchoredPlacement,
	AnchoredSide,
	AnchoredWidth,
	UseAnchoredPositionOptions,
	UseAnchoredPositionReturn,
};
export { useAnchoredPosition };

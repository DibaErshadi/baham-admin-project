'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * The shared behaviour of every floating surface: portal target, dismiss-on-outside, dismiss-on-Escape,
 * scroll lock, focus trap and focus restore.
 *
 * Each of those was written separately in eight components (modal, drawer, tooltip, popover, both
 * selects, the profile menu, the row-action menu) with three different pointer events and three
 * different definitions of "outside", and only the modal ever trapped or restored focus. Positioning
 * lives in `useAnchoredPosition`, which composes over the same refs; nothing below does.
 */

// Elements that can receive keyboard focus — used to move focus in and to keep Tab/Shift+Tab inside.
const FOCUSABLE_SELECTOR =
	'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

type UseOverlayOptions = {
	/** Whether the surface is currently shown. Every behaviour below is inert while it is `false`. */
	open: boolean;
	onClose?: () => void;
	/** Dismiss on a pointer press outside both the surface and the trigger. */
	closeOnOutside?: boolean;
	/** Dismiss on Escape. */
	closeOnEscape?: boolean;
	/** Freeze the page behind the surface — only a full-screen dialog or drawer needs this. */
	lockScroll?: boolean;
	/** Keep Tab/Shift+Tab inside the surface. Requires `surfaceProps` to be spread onto it. */
	trapFocus?: boolean;
	/** Move focus into the surface on open and back to the trigger on close. Defaults to `trapFocus`. */
	autoFocus?: boolean;
	/** Suspend every behaviour — an undismissable surface mid-submit, say. */
	disabled?: boolean;
};

interface UseOverlayReturn<TSurface extends HTMLElement, TTrigger extends HTMLElement> {
	/** The floating panel itself. Required — "outside" is defined relative to it. */
	surfaceRef: React.RefObject<TSurface | null>;
	/** The control that opened it, so pressing it again is not treated as an outside press. Optional. */
	triggerRef: React.RefObject<TTrigger | null>;
	/** `document.body` after mount, `null` during SSR — pass straight to `createPortal`. */
	portalTarget: HTMLElement | null;
	/** Spread onto the surface element; carries the focus trap. */
	surfaceProps: { onKeyDown: (event: React.KeyboardEvent<TSurface>) => void };
}

function useOverlay<TSurface extends HTMLElement = HTMLDivElement, TTrigger extends HTMLElement = HTMLElement>({
	open,
	onClose,
	closeOnOutside = true,
	closeOnEscape = true,
	lockScroll = false,
	trapFocus = false,
	autoFocus = trapFocus,
	disabled = false,
}: UseOverlayOptions): UseOverlayReturn<TSurface, TTrigger> {
	const surfaceRef = useRef<TSurface | null>(null);
	const triggerRef = useRef<TTrigger | null>(null);
	const previouslyFocused = useRef<HTMLElement | null>(null);

	// `onClose` is nearly always an inline arrow, so reading it through a ref keeps the listeners below
	// from tearing down and re-subscribing on every render of the consumer.
	const onCloseRef = useRef(onClose);
	useEffect(() => {
		onCloseRef.current = onClose;
	});

	// `document` is unavailable during the server render, so the portal target arrives after mount.
	const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
	useEffect(() => setPortalTarget(document.body), []);

	const active = open && !disabled;

	useEffect(() => {
		if (!active || (!closeOnOutside && !closeOnEscape)) return;

		// `pointerdown` covers mouse, touch and pen in one listener and lands before focus moves — the
		// mix of `click`, `mousedown` and `mousedown`+`touchstart` it replaces behaved differently on
		// touch depending on which component you were in.
		const pointerHandler = (event: PointerEvent) => {
			if (!closeOnOutside) return;
			const target = event.target as Node | null;
			if (!target) return;
			// A portaled surface is not a DOM descendant of its trigger, so both have to count as inside.
			if (surfaceRef.current?.contains(target)) return;
			if (triggerRef.current?.contains(target)) return;
			onCloseRef.current?.();
		};

		const keyHandler = (event: KeyboardEvent) => {
			if (!closeOnEscape || event.key !== 'Escape') return;
			onCloseRef.current?.();
		};

		document.addEventListener('pointerdown', pointerHandler);
		document.addEventListener('keydown', keyHandler);

		return () => {
			document.removeEventListener('pointerdown', pointerHandler);
			document.removeEventListener('keydown', keyHandler);
		};
	}, [active, closeOnOutside, closeOnEscape]);

	useEffect(() => {
		if (!active || !lockScroll) return;

		// Restore the previous value rather than `''`: a select opened inside a modal would otherwise
		// release the modal's own lock when it closed.
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, [active, lockScroll]);

	useEffect(() => {
		if (!active || !autoFocus) return;

		previouslyFocused.current = document.activeElement as HTMLElement | null;
		// One frame late, so the surface is mounted and painted before it is focused.
		const frame = requestAnimationFrame(() => {
			const node = surfaceRef.current;
			if (!node) return;
			(node.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? node).focus();
		});

		return () => {
			cancelAnimationFrame(frame);
			previouslyFocused.current?.focus?.();
		};
	}, [active, autoFocus]);

	const keyDownHandler = useCallback(
		(event: React.KeyboardEvent<TSurface>) => {
			if (!trapFocus || event.key !== 'Tab') return;

			const node = surfaceRef.current;
			if (!node) return;

			const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
			if (focusable.length === 0) {
				event.preventDefault();
				return;
			}

			const first = focusable[0]!;
			const last = focusable[focusable.length - 1]!;
			const activeElement = document.activeElement as HTMLElement | null;

			if (event.shiftKey && (activeElement === first || activeElement === node)) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		},
		[trapFocus],
	);

	const surfaceProps = useMemo(() => ({ onKeyDown: keyDownHandler }), [keyDownHandler]);

	return { surfaceRef, triggerRef, portalTarget, surfaceProps };
}

export type { UseOverlayReturn };
export { useOverlay };

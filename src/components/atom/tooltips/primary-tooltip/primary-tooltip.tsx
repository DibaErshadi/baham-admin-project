'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { createPortal } from 'react-dom';

import type { AnchoredPlacement, AnchoredSide } from '@/hooks/use-anchored-position/use-anchored-position';
import { useAnchoredPosition } from '@/hooks/use-anchored-position/use-anchored-position';
import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

type TooltipSide = 'top' | 'right' | 'bottom' | 'left';
type TooltipAlign = 'start' | 'center' | 'end';

export type PrimaryTooltipProps = {
	boxProps?: React.ComponentProps<'div'>;
	content?: string | React.ReactNode | ((onClose: () => void) => React.ReactNode);
	children?: React.ReactNode;
	delayDuration?: number;
	side?: TooltipSide;
	align?: TooltipAlign;
	contentProps?: React.ComponentProps<'div'>;
	arrow?: boolean;
};

// ─── Placement ────────────────────────────────────────────────────────────────

// `side`/`align` stay the public API, but the hook takes one flat placement whose align token is
// spelled positionally — `left|center|right` on a vertical side, `top|center|bottom` on a horizontal
// one — so the mapping is a table rather than a template string.
const PLACEMENT: Record<TooltipSide, Record<TooltipAlign, AnchoredPlacement>> = {
	top: { start: 'top-left', center: 'top-center', end: 'top-right' },
	bottom: { start: 'bottom-left', center: 'bottom-center', end: 'bottom-right' },
	left: { start: 'left-top', center: 'left-center', end: 'left-bottom' },
	right: { start: 'right-top', center: 'right-center', end: 'right-bottom' },
};

const arrowClassMap: Record<AnchoredSide, string> = {
	top: 'top-full left-1/2 -translate-x-1/2 border-l border-b -mt-1 rotate-135',
	bottom: 'bottom-full left-1/2 -translate-x-1/2 border-r border-t -mb-1',
	left: 'left-full top-1/2 -translate-y-1/2 border-r border-t -ml-1',
	right: 'right-full top-1/2 -translate-y-1/2 border-l border-b -mr-1',
};

// ─── Component ────────────────────────────────────────────────────────────────

export const PrimaryTooltip: React.FC<PrimaryTooltipProps> = ({
	boxProps,
	content,
	children,
	delayDuration = 300,
	side = 'top',
	align = 'center',
	contentProps,
	arrow = true,
}) => {
	const [open, setOpen] = useState(false);
	const [visible, setVisible] = useState(false);

	const showTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
	const hideTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const closeHandler = useCallback(() => {
		clearTimeout(showTimerRef.current);
		clearTimeout(hideTimerRef.current);
		setVisible(false);
		setOpen(false);
	}, []);

	// A hover tooltip needs no outside-press handling (leaving the trigger already closes it), but
	// WCAG 1.4.13 requires hover content to be dismissable without moving the pointer — so Escape.
	const { surfaceRef, triggerRef, portalTarget } = useOverlay<HTMLDivElement, HTMLDivElement>({
		open,
		onClose: closeHandler,
		closeOnOutside: false,
	});

	// Flip and clamp come free with the hook; the hand-rolled positioner it replaces had neither, so a
	// tooltip near a viewport edge simply ran off it.
	const { style, side: resolvedSide } = useAnchoredPosition<HTMLDivElement, HTMLDivElement>({
		open,
		surfaceRef,
		triggerRef,
		placement: PLACEMENT[side][align],
		gap: 8,
	});

	const mouseEnterHandler = useCallback(() => {
		clearTimeout(hideTimerRef.current);
		showTimerRef.current = setTimeout(() => setOpen(true), delayDuration);
	}, [delayDuration]);

	const mouseLeaveHandler = useCallback(() => {
		clearTimeout(showTimerRef.current);
		setVisible(false);
		hideTimerRef.current = setTimeout(() => setOpen(false), 200);
	}, []);

	// ─── Effects ──────────────────────────────────────────────────────────────

	// Fade in on the frame after mount, once the hook has measured and placed the surface.
	useEffect(() => {
		if (!open) return;
		const raf = requestAnimationFrame(() => setVisible(true));
		return () => cancelAnimationFrame(raf);
	}, [open]);

	useEffect(
		() => () => {
			clearTimeout(showTimerRef.current);
			clearTimeout(hideTimerRef.current);
		},
		[],
	);

	// ─── Render ───────────────────────────────────────────────────────────────

	if (!content) {
		return (
			<div {...boxProps} className={boxProps?.className}>
				{children}
			</div>
		);
	}

	return (
		<div
			{...boxProps}
			ref={triggerRef}
			className={cn('relative inline-block', boxProps?.className)}
			onMouseEnter={mouseEnterHandler}
			onMouseLeave={mouseLeaveHandler}
		>
			{children}

			{open &&
				portalTarget &&
				createPortal(
					<div
						{...contentProps}
						ref={surfaceRef}
						role='tooltip'
						style={style}
						className={cn(
							'z-600 w-max max-w-xs px-3 py-2 text-sm',
							'bg-surface-secondary text-text-primary border border-divider/40 rounded-md',
							'transition-opacity duration-200 ease-premium',
							visible ? 'opacity-100' : 'pointer-events-none opacity-0',
							contentProps?.className,
						)}
						onMouseEnter={() => clearTimeout(hideTimerRef.current)}
						onMouseLeave={mouseLeaveHandler}
					>
						{arrow && (
							// Fed the *resolved* side: after a flip the prop no longer says where the trigger is.
							<div
								className={cn(
									'absolute w-2 h-2 rotate-45 bg-surface-secondary border-divider/40',
									arrowClassMap[resolvedSide],
								)}
							/>
						)}

						<div className='relative z-10'>
							{typeof content === 'string' ? (
								<span>{content}</span>
							) : typeof content === 'function' ? (
								content(closeHandler)
							) : (
								content
							)}
						</div>
					</div>,
					portalTarget,
				)}
		</div>
	);
};

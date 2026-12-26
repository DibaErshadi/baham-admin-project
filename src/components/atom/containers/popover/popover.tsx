'use client';

import type React from 'react';
import { useLayoutEffect } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';

import type { AnchoredPlacement, AnchoredWidth } from '@/hooks/use-anchored-position/use-anchored-position';
import { useAnchoredPosition } from '@/hooks/use-anchored-position/use-anchored-position';
import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PopoverProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'div'>;
	//
	anchorRef: React.RefObject<HTMLElement | null>;
	open: boolean;
	onClose?: () => void;
	//
	placement?: AnchoredPlacement;
	width?: AnchoredWidth;
	gap?: number;
	closeOnInsideClick?: boolean;
	//
	className?: string;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const Popover: React.FC<PopoverProps> = ({
	children,
	boxProps,
	//
	anchorRef,
	open,
	onClose,
	//
	placement = 'top-center',
	width = 'trigger',
	gap = 4,
	closeOnInsideClick = true,
	//
	className = '',
}) => {
	const { surfaceRef, triggerRef, portalTarget } = useOverlay<HTMLDivElement, HTMLElement>({ open, onClose });

	// The anchor is owned by the caller, so `useOverlay`'s own trigger ref has to be pointed at it —
	// without this the press that opens the popover also counts as "outside" and the toggle fights itself.
	useLayoutEffect(() => {
		triggerRef.current = anchorRef.current;
	});

	const { style } = useAnchoredPosition<HTMLDivElement, HTMLElement>({
		open,
		surfaceRef,
		triggerRef,
		placement,
		width,
		gap,
	});

	// ─── Render ───────────────────────────────────────────────────────────────

	if (!portalTarget) return null;

	return createPortal(
		<AnimatePresence>
			{open && (
				<motion.div
					ref={surfaceRef}
					role='dialog'
					aria-modal='false'
					style={style}
					variants={motionPresets.scaleIn()}
					initial='hidden'
					animate='visible'
					exit='exit'
					onClick={() => closeOnInsideClick && onClose?.()}
					className={cn('z-500 pointer-events-auto', boxProps?.className, className)}
				>
					{children}
				</motion.div>
			)}
		</AnimatePresence>,
		portalTarget,
	);
};

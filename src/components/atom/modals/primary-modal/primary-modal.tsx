'use client';

import { useEffect, useId, useRef, useState } from 'react';

import type { HTMLMotionProps } from 'framer-motion';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

export type ModalSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | 'full' | 'auto';
export type ModalBackdrop = 'transparent' | 'opaque' | 'blur';
export type ModalPlacement = 'top' | 'center' | 'bottom';

export type PrimaryModalProps = {
	boxProps?: React.ComponentProps<'div'>;

	onClose?: () => void;
	onCloseDisabled?: boolean;
	hideCloseIcon?: boolean;
	size?: ModalSize;
	placement?: ModalPlacement;
	backdrop?: ModalBackdrop;
	backdropDisable?: boolean;

	contentProps?: HTMLMotionProps<'div'>;
	header?: string | ((onClose: () => void) => React.ReactNode);
	headerProps?: React.ComponentProps<'div'>;
	body?: (onClose: () => void) => React.ReactNode;
	bodyProps?: HTMLMotionProps<'div'>;
	footer?: (onClose: () => void) => React.ReactNode;
	footerProps?: HTMLMotionProps<'div'>;
};

// ─── Style Maps ───────────────────────────────────────────────────────────────

const modalWidthMap: Record<ModalSize, string> = {
	xs: 'w-xs',
	sm: 'w-sm',
	md: 'w-md',
	lg: 'w-lg',
	xl: 'w-xl',
	'2xl': 'w-2xl',
	'3xl': 'w-3xl',
	'4xl': 'w-4xl',
	'5xl': 'w-5xl',
	full: 'w-full h-dvh',
	auto: 'w-auto',
};

const modalPlacementMap: Record<ModalPlacement, string> = {
	top: 'items-start pt-[5dvh]',
	center: 'items-center',
	bottom: 'items-end pb-[5dvh]',
};

const modalBackdropMap: Record<ModalBackdrop, string> = {
	transparent: 'bg-transparent',
	opaque: 'bg-divider/80',
	blur: 'bg-divider/60 backdrop-blur-xs backdrop-brightness-50',
};

// ─── Component ────────────────────────────────────────────────────────────────

export const PrimaryModal: React.FC<PrimaryModalProps> = ({
	boxProps,

	onClose,
	onCloseDisabled,
	hideCloseIcon,
	size = '4xl',
	placement = 'center',
	backdrop = 'blur',
	backdropDisable = false,

	contentProps,
	header,
	headerProps,
	body,
	bodyProps,
	footer,
	footerProps,
}) => {
	const [isVisible, setIsVisible] = useState(false);
	const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const headerId = useId();
	const labelledBy = header && typeof header === 'string' ? headerId : undefined;

	// A dialog takes the full set: it locks the page, traps Tab and hands focus back to the trigger.
	// The backdrop press stays local — it is a click on the dialog's own scrim, not outside the surface.
	// Only the Escape route is gated: an undismissable dialog still locks the page and holds focus.
	const { surfaceRef, surfaceProps } = useOverlay<HTMLDivElement>({
		open: isVisible,
		onClose: () => closeHandler(),
		closeOnOutside: false,
		closeOnEscape: !backdropDisable && !onCloseDisabled,
		lockScroll: true,
		trapFocus: true,
	});

	useEffect(() => {
		const timer = requestAnimationFrame(() => setIsVisible(true));
		return () => {
			cancelAnimationFrame(timer);
			if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
		};
	}, []);

	const closeHandler = () => {
		if (onCloseDisabled) return;

		setIsVisible(false);

		if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
		closeTimerRef.current = setTimeout(() => {
			onClose?.();
		}, 350);
	};

	const backdropClickHandler = (e: React.MouseEvent<HTMLDivElement>) => {
		if (backdropDisable || e.target !== e.currentTarget) return;
		closeHandler();
	};

	// ─── Computed ─────────────────────────────────────────────────────────────
	const sizeClassName = modalWidthMap[size];
	const maxSizeClassName =
		size === 'full' ? '' : size === 'auto' ? 'max-w-[95vw] max-h-[90dvh]' : 'max-w-[90vw] max-h-[90dvh]';
	const roundedClassName = size === 'full' ? '' : 'rounded-2xl';
	const placementClassName = modalPlacementMap[placement];
	const backdropClassName = modalBackdropMap[backdrop];

	// ─── Motion ───────────────────────────────────────────────────────────────
	const backdropVariants = {
		hidden: { opacity: 0 },
		visible: { opacity: 1 },
		exit: { opacity: 0 },
	};

	const contentVariants = {
		hidden:
			placement === 'top'
				? { opacity: 0, scale: 0.9, y: -60, rotateX: 10 }
				: placement === 'bottom'
					? { opacity: 0, scale: 0.9, y: 60, rotateX: -10 }
					: { opacity: 0, scale: 0.85, y: 40 },
		visible: {
			opacity: 1,
			scale: 1,
			y: 0,
			rotateX: 0,
		},
		exit:
			placement === 'top'
				? { opacity: 0, scale: 0.9, y: -40, rotateX: 10 }
				: placement === 'bottom'
					? { opacity: 0, scale: 0.9, y: 40, rotateX: -10 }
					: { opacity: 0, scale: 0.85, y: 40 },
	};

	const bodyVariants = {
		hidden: { opacity: 0 },
		visible: { opacity: 1, transition: { delay: 0.15, duration: 0.3 } },
	};

	const footerVariants = {
		hidden: { opacity: 0, y: 20 },
		visible: { opacity: 1, y: 0, transition: { delay: 0.3, duration: 0.4 } },
	};

	return (
		<div {...boxProps} className={cn(boxProps?.className, 'contents')}>
			<AnimatePresence mode='wait'>
				{isVisible && (
					<motion.div
						className={cn(
							backdropClassName,
							placementClassName,
							'fixed inset-0 z-300 flex justify-center',
							size === 'full' ? '' : 'p-4',
						)}
						variants={backdropVariants}
						initial='hidden'
						animate='visible'
						exit='exit'
						transition={{ duration: motionPresets.DURATION.base, ease: motionPresets.EASE_IN_OUT }}
						onClick={backdropClickHandler}
					>
						<motion.div
							{...contentProps}
							ref={surfaceRef}
							role='dialog'
							aria-modal='true'
							aria-labelledby={labelledBy}
							tabIndex={-1}
							{...surfaceProps}
							className={cn(
								contentProps?.className,
								sizeClassName,
								maxSizeClassName,
								roundedClassName,
								'bg-surface-primary border border-divider/20 shadow-2xl relative flex flex-col outline-none',
								size === 'full' ? '' : 'overflow-hidden',
							)}
							variants={contentVariants}
							initial='hidden'
							animate='visible'
							exit='exit'
							transition={{
								duration: 0.35,
								ease: motionPresets.EASE_BACK,
							}}
							onClick={(e) => e.stopPropagation()}
						>
							{/* Close Button */}
							{!hideCloseIcon && (
								<motion.button
									type='button'
									disabled={onCloseDisabled}
									onClick={closeHandler}
									className='
										absolute inset-e-4 top-4 z-10 flex size-10 cursor-pointer items-center justify-center
										rounded-xl border border-divider/30 bg-surface-primary text-text-secondary transition-colors duration-200
										hover:border-danger/40 hover:text-danger
										disabled:cursor-not-allowed disabled:opacity-50
										focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40
									'
									aria-label='بستن'
									whileHover={{ scale: 1.05 }}
									whileTap={{ scale: 0.95 }}
									transition={{ duration: 0.2 }}
								>
									<X size={20} strokeWidth={2} />
								</motion.button>
							)}

							{/* Header */}
							{header && (
								<div
									{...headerProps}
									className={cn(
										headerProps?.className,
										typeof header === 'string' &&
											'flex min-h-16 w-full items-center border-b border-divider/25 px-5 pe-16 py-4',
									)}
								>
									{typeof header === 'string' ? (
										<div id={headerId} className='w-full text-start text-lg font-bold text-text-primary'>
											{header}
										</div>
									) : (
										header(closeHandler)
									)}
								</div>
							)}

							{/* Body */}
							{body && (
								<motion.div
									{...bodyProps}
									className={cn(bodyProps?.className, 'flex-1 overflow-y-auto')}
									variants={bodyVariants}
									initial='hidden'
									animate='visible'
								>
									{body(closeHandler)}
								</motion.div>
							)}

							{/* Footer */}
							{footer && (
								<motion.div
									{...footerProps}
									className={cn(footerProps?.className)}
									variants={footerVariants}
									initial='hidden'
									animate='visible'
								>
									{footer(closeHandler)}
								</motion.div>
							)}
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

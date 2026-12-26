'use client';

import { useEffect, useId, useRef, useState } from 'react';

import type { HTMLMotionProps } from 'framer-motion';
import { AnimatePresence, motion } from 'framer-motion';
import { XCircle } from 'lucide-react';

import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

export type DrawerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | 'full';
export type DrawerBackdrop = 'transparent' | 'opaque' | 'blur';
export type DrawerSide = 'left' | 'right' | 'top' | 'bottom';

export type PrimaryDrawerProps = {
	boxProps?: React.ComponentProps<'div'>;

	onClose?: () => void;
	onCloseDisabled?: boolean;
	hideCloseIcon?: boolean;
	size?: DrawerSize;
	backdrop?: DrawerBackdrop;
	backdropDisable?: boolean;

	side?: DrawerSide;

	contentProps?: HTMLMotionProps<'div'>;
	header?: string | ((onClose: () => void) => React.ReactNode);
	headerProps?: HTMLMotionProps<'div'>;
	body?: (onClose: () => void) => React.ReactNode;
	bodyProps?: HTMLMotionProps<'div'>;
	footer?: (onClose: () => void) => React.ReactNode;
	footerProps?: HTMLMotionProps<'div'>;
};

// ─── Style Maps ───────────────────────────────────────────────────────────────

const widthMap: Record<DrawerSize, string> = {
	xs: 'w-xs',
	sm: 'w-sm',
	md: 'w-md',
	lg: 'w-lg',
	xl: 'w-xl',
	'2xl': 'w-2xl',
	'3xl': 'w-3xl',
	'4xl': 'w-4xl',
	'5xl': 'w-5xl',
	full: 'w-full',
};

const heightMap: Record<DrawerSize, string> = {
	xs: 'h-xs',
	sm: 'h-sm',
	md: 'h-md',
	lg: 'h-lg',
	xl: 'h-xl',
	'2xl': 'h-2xl',
	'3xl': 'h-3xl',
	'4xl': 'h-4xl',
	'5xl': 'h-5xl',
	full: 'h-full',
};

const positionMap: Record<DrawerSide, string> = {
	left: 'left-0 top-0',
	right: 'right-0 top-0',
	top: 'top-0 left-0',
	bottom: 'bottom-0 left-0',
};

const roundedMap: Record<DrawerSide, string> = {
	left: 'rounded-r-2xl',
	right: 'rounded-l-2xl',
	top: 'rounded-b-2xl',
	bottom: 'rounded-t-2xl',
};

// The close button sits on the edge the drawer slides in from, never over the panel's own content.
const closePositionMap: Record<DrawerSide, string> = {
	left: 'right-3 top-3',
	right: 'left-3 top-3',
	top: 'left-3 bottom-3',
	bottom: 'left-3 top-3',
};

const headerRoundedMap: Record<DrawerSide, string> = {
	left: 'rounded-tr-lg',
	right: 'rounded-tl-lg',
	top: 'rounded-b-lg',
	bottom: 'rounded-t-lg',
};

const backdropMap: Record<DrawerBackdrop, string> = {
	transparent: 'bg-transparent',
	opaque: 'bg-divider/80',
	blur: 'bg-divider/60 backdrop-blur-md',
};

// ─── Component ────────────────────────────────────────────────────────────────

export const PrimaryDrawer: React.FC<PrimaryDrawerProps> = ({
	boxProps,

	onClose,
	onCloseDisabled,
	hideCloseIcon,
	size = 'md',
	backdrop = 'opaque',
	backdropDisable = false,

	side = 'right',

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
	const labelledBy = typeof header === 'string' ? headerId : undefined;

	// Same contract as `PrimaryModal`: a drawer is a dialog, so it also traps Tab and returns focus to
	// the trigger — behaviour it did not have before the shared hook. The backdrop press stays local.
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
		}, 400);
	};

	const backdropClickHandler = (e: React.MouseEvent<HTMLDivElement>) => {
		if (backdropDisable || e.target !== e.currentTarget) return;
		closeHandler();
	};

	// ─── Computed ─────────────────────────────────────────────────────────────
	const isHorizontal = side === 'left' || side === 'right';

	const sizeClassName = isHorizontal ? widthMap[size] : heightMap[size];
	const maxSizeClassName = isHorizontal ? 'max-w-[90vw] h-dvh' : 'w-screen max-h-[90dvh]';
	const positionClassName = positionMap[side];
	const roundedClassName = roundedMap[side];
	const backdropClassName = backdropMap[backdrop];
	const closeButtonPositionClassName = closePositionMap[side];
	const headerRoundedClassName = headerRoundedMap[side];

	// A string header is a full-width bar, so a floating close button would sit on top of the title —
	// it moves into the header row instead and only floats when there is no bar to hold it.
	const isBarHeader = typeof header === 'string';
	const showFloatingClose = !hideCloseIcon && !isBarHeader;
	const showHeaderClose = !hideCloseIcon && isBarHeader;

	// ─── Motion ───────────────────────────────────────────────────────────────
	const backdropVariants = {
		hidden: { opacity: 0 },
		visible: { opacity: 1 },
		exit: { opacity: 0 },
	};

	const contentVariants = {
		hidden:
			side === 'left'
				? { x: '-100%', opacity: 0.8 }
				: side === 'right'
					? { x: '100%', opacity: 0.8 }
					: side === 'top'
						? { y: '-100%', opacity: 0.8 }
						: { y: '100%', opacity: 0.8 },
		visible: {
			x: 0,
			y: 0,
			opacity: 1,
		},
		exit:
			side === 'left'
				? { x: '-100%', opacity: 0.5 }
				: side === 'right'
					? { x: '100%', opacity: 0.5 }
					: side === 'top'
						? { y: '-100%', opacity: 0.5 }
						: { y: '100%', opacity: 0.5 },
	};

	const headerVariants = {
		hidden: isHorizontal ? { opacity: 0, x: side === 'left' ? -30 : 30 } : { opacity: 0, y: side === 'top' ? -30 : 30 },
		visible: {
			opacity: 1,
			x: 0,
			y: 0,
			transition: { delay: 0.1, duration: 0.3 },
		},
	};

	const bodyVariants = {
		hidden: { opacity: 0 },
		visible: {
			opacity: 1,
			transition: { delay: 0.15, duration: 0.3 },
		},
	};

	const footerVariants = {
		hidden: isHorizontal ? { opacity: 0, x: side === 'left' ? -30 : 30 } : { opacity: 0, y: side === 'top' ? -30 : 30 },
		visible: {
			opacity: 1,
			x: 0,
			y: 0,
			transition: { delay: 0.2, duration: 0.3 },
		},
	};

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<AnimatePresence mode='wait'>
				{isVisible && (
					<motion.div
						className={cn(backdropClassName, 'fixed inset-0 z-300')}
						variants={backdropVariants}
						initial='hidden'
						animate='visible'
						exit='exit'
						transition={{ duration: motionPresets.DURATION.base, ease: motionPresets.EASE_IN_OUT }}
						onClick={backdropClickHandler}
					>
						<motion.div
							{...contentProps}
							{...surfaceProps}
							ref={surfaceRef}
							role='dialog'
							aria-modal='true'
							aria-labelledby={labelledBy}
							tabIndex={-1}
							className={cn(
								contentProps?.className,
								sizeClassName,
								maxSizeClassName,
								positionClassName,
								roundedClassName,
								'bg-surface-secondary border border-divider/40 shadow-2xl fixed flex flex-col overflow-hidden outline-none',
							)}
							variants={contentVariants}
							initial='hidden'
							animate='visible'
							exit='exit'
							transition={{
								duration: 0.4,
								ease: [0.32, 0.72, 0, 1],
							}}
							onClick={(e) => e.stopPropagation()}
						>
							{/* Close Button */}
							{showFloatingClose && (
								<motion.button
									type='button'
									disabled={onCloseDisabled}
									onClick={closeHandler}
									className={cn(
										closeButtonPositionClassName,
										'absolute z-10 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none group',
									)}
									aria-label='بستن'
									whileHover={{ scale: 1.1, rotate: 90 }}
									whileTap={{ scale: 0.95 }}
									transition={{ duration: 0.2 }}
								>
									<XCircle
										size={32}
										strokeWidth={1.5}
										className='text-text-tertiary group-hover:text-danger transition-colors duration-200'
									/>
								</motion.button>
							)}

							{/* Header */}
							{header && (
								<motion.div
									{...headerProps}
									className={cn(
										headerProps?.className,
										isBarHeader &&
											cn(
												'min-h-12 w-full flex items-center justify-between gap-3 px-4 py-2 bg-primary',
												headerRoundedClassName,
												'border-b border-divider/40',
											),
									)}
									variants={headerVariants}
									initial='hidden'
									animate='visible'
								>
									{isBarHeader ? (
										<>
											<div id={headerId} className='min-w-0 truncate text-base font-medium text-on-primary'>
												{header}
											</div>

											{showHeaderClose && (
												<motion.button
													type='button'
													disabled={onCloseDisabled}
													onClick={closeHandler}
													className='shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none'
													aria-label='بستن'
													whileHover={{ scale: 1.1, rotate: 90 }}
													whileTap={{ scale: 0.95 }}
													transition={{ duration: 0.2 }}
												>
													<XCircle
														size={22}
														strokeWidth={1.75}
														className='text-on-primary/75 hover:text-on-primary transition-colors duration-200'
													/>
												</motion.button>
											)}
										</>
									) : (
										(header as (onClose: () => void) => React.ReactNode)(closeHandler)
									)}
								</motion.div>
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

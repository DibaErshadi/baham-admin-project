'use client';

import { useCallback, useRef, useState } from 'react';

import { motion } from 'framer-motion';
import { Loader } from 'lucide-react';

import { Popover } from '@/components/atom';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ButtonVariant = 'solid' | 'outline' | 'ghost' | 'link';
export type ButtonColor = 'primary' | 'secondary' | 'tertiary' | 'success' | 'danger' | 'warning' | 'info' | 'neutral';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export type PrimaryButtonProps = {
	boxProps?: React.ComponentProps<'div'>;

	children?: React.ReactNode;
	content?: string;

	variant?: ButtonVariant;
	color?: ButtonColor;
	size?: ButtonSize;

	loading?: boolean;
	disabled?: boolean;
	disabledMessage?: string;

	startIcon?: React.ReactNode;
	endIcon?: React.ReactNode;

	onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
	className?: string;
	type?: 'button' | 'submit' | 'reset';
};

// ─── Style Maps ───────────────────────────────────────────────────────────────

// Heights step on the 4px grid and line up with the input control height (`md` = 40px), so a
// button and a field can sit side by side in a filter bar without a 1px seam.
const sizeMap: Record<ButtonSize, string> = {
	xs: 'h-7  px-2.5 text-xs  rounded-md',
	sm: 'h-8  px-3   text-sm  rounded-lg',
	md: 'h-10 px-4   text-sm  rounded-lg',
	lg: 'h-12 px-6   text-base rounded-xl',
};

// Link buttons render inline as text — keep the font size, drop the button-box height/padding.
const linkSizeMap: Record<ButtonSize, string> = {
	xs: 'text-xs',
	sm: 'text-sm',
	md: 'text-sm',
	lg: 'text-base',
};

// Brand colours own real `-hover`/`-active` steps, so they shift hue instead of faking depth with
// `brightness`, which inverts meaning between themes. State colours have no such steps and keep the
// filter fallback.
const solidMap: Record<ButtonColor, string> = {
	primary:
		'bg-primary border-2 border-transparent   text-on-primary active:bg-primary-active   hover:bg-primary-hover focus:bg-primary  focus:border-primary-focus disabled:bg-primary-disabled  disabled:text-on-disabled',
	secondary: 'bg-secondary text-on-secondary hover:bg-secondary-hover active:bg-secondary-active',
	tertiary: 'bg-tertiary  text-on-tertiary  hover:bg-tertiary-hover  active:bg-tertiary-active',
	success: 'bg-success-fill   text-on-success   hover:brightness-110 active:brightness-95',
	danger:
		'bg-danger    text-on-danger active:bg-danger-active  hover:bg-danger-hover  focus:bg-danger border-2 border-transparent focus:border-danger-focus disabled:bg-danger-disabled  disabled:text-on-disabled',
	warning: 'bg-warning-fill   text-on-warning   hover:brightness-110 active:brightness-95',
	info: 'bg-info-fill      text-on-info      hover:brightness-110 active:brightness-95',
	neutral: 'bg-divider   text-on-neutral   hover:brightness-110 active:brightness-95',
};

// Outlines sit on the page, so they carry the surface fill — a transparent outline button over a
// tinted panel loses its edge.
const outlineMap: Record<ButtonColor, string> = {
	primary:
		'border-1 border-primary    text-primary   bg-surface-primary active:bg-primary-active  active:border-primary hover:bg-primary-active  hover:border-primary focus:bg-surface-primary focus:border-primary focus:border-2 disabled:bg-primary-disabled  disabled:text-on-disabled',
	secondary: 'border border-secondary/45 text-secondary bg-surface-primary hover:bg-secondary/8 hover:border-secondary',
	tertiary: 'border border-tertiary/45  text-tertiary  bg-surface-primary hover:bg-tertiary/8  hover:border-tertiary',
	success: 'border border-success/45   text-success   bg-surface-primary hover:bg-success/8   hover:border-success',
	danger: 'border border-danger/45    text-danger    bg-surface-primary hover:bg-danger/8    hover:border-danger',
	warning: 'border border-warning/45   text-warning   bg-surface-primary hover:bg-warning/8   hover:border-warning',
	info: 'border border-info/45      text-info      bg-surface-primary hover:bg-info/8      hover:border-info',
	neutral:
		'border border-divider/40   text-text-secondary bg-surface-primary hover:bg-surface-tertiary hover:border-divider/60',
};

const ghostMap: Record<ButtonColor, string> = {
	primary:
		'text-primary active:bg-primary-active   hover:bg-primary-active focus:bg-surface-primary focus:border-primary focus:border-2 disabled:bg-primary-disabled  disabled:text-on-disabled',
	secondary: 'text-secondary hover:bg-secondary/10',
	tertiary: 'text-tertiary  hover:bg-tertiary/10',
	success: 'text-success   hover:bg-success/10',
	danger: 'text-danger    hover:bg-danger/10',
	warning: 'text-warning   hover:bg-warning/10',
	info: 'text-info      hover:bg-info/10',
	neutral: 'text-text-secondary hover:bg-surface-tertiary hover:text-text-primary',
};

const linkMap: Record<ButtonColor, string> = {
	primary: 'text-primary   hover:underline underline-offset-2',
	secondary: 'text-secondary hover:underline underline-offset-2',
	tertiary: 'text-tertiary  hover:underline underline-offset-2',
	success: 'text-success   hover:underline underline-offset-2',
	danger: 'text-danger    hover:underline underline-offset-2',
	warning: 'text-warning   hover:underline underline-offset-2',
	info: 'text-info      hover:underline underline-offset-2',
	neutral: 'text-divider   hover:underline underline-offset-2',
};

const variantMap = { solid: solidMap, outline: outlineMap, ghost: ghostMap, link: linkMap } as const;

// ─── Component ────────────────────────────────────────────────────────────────

export const PrimaryButton: React.FC<PrimaryButtonProps> = ({
	boxProps,
	children,
	content,
	variant = 'solid',
	color = 'primary',
	size = 'md',
	loading,
	disabled,
	disabledMessage,
	startIcon,
	endIcon,
	onClick,
	className,
	type = 'button',
}) => {
	const isDisabled = disabled || loading;
	const canShowPopover = !!disabled && !!disabledMessage;

	const [popoverOpen, popoverOpenDispatch] = useState(false);
	const buttonRef = useRef<HTMLButtonElement>(null);

	const clickHandler = useCallback(
		(e: React.MouseEvent<HTMLButtonElement>) => {
			if (isDisabled) return;
			onClick?.(e);
		},
		[isDisabled, onClick],
	);

	const wrapperClickHandler = useCallback(() => {
		if (canShowPopover && !popoverOpen) popoverOpenDispatch(true);
	}, [canShowPopover, popoverOpen]);

	const popoverCloseHandler = useCallback(() => popoverOpenDispatch(false), []);

	const variantClass = variantMap[variant][color];
	// A loading button is busy, not unavailable: it keeps its fill (the shimmer is the only signal
	// that reads at a glance) and only loses pointer interaction.
	const disabledClass = disabled
		? 'opacity-55 saturate-50 cursor-not-allowed pointer-events-none'
		: loading
			? 'cursor-progress pointer-events-none'
			: 'cursor-pointer';
	const linkMotion = variant === 'link';
	const sizeClass = linkMotion ? linkSizeMap[size] : sizeMap[size];

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div className={cn('relative', canShowPopover && 'cursor-pointer')} onClick={wrapperClickHandler}>
				<motion.button
					ref={buttonRef}
					type={type}
					disabled={!!isDisabled}
					onClick={clickHandler}
					whileHover={!isDisabled && !linkMotion ? motionPresets.hoverLift : undefined}
					whileTap={!isDisabled && !linkMotion ? motionPresets.tap : undefined}
					transition={motionPresets.SPRING}
					className={cn(
						'relative w-full flex items-center justify-center gap-2 font-semibold transition-[background-color,border-color,box-shadow,color] duration-200 select-none overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-primary',
						variant === 'solid' && 'shadow-xs hover:shadow-sm',
						linkMotion && 'rounded-md',
						sizeClass,
						variantClass,
						disabledClass,
						className,
					)}
				>
					{loading && variant === 'solid' && (
						<motion.span
							className='absolute inset-0 bg-linear-to-r from-transparent via-current/20 to-transparent will-change-transform'
							initial={{ x: '-100%' }}
							animate={{ x: '100%' }}
							transition={{ duration: 1.2, repeat: Infinity, ease: 'linear' }}
						/>
					)}

					<span className='flex items-center gap-2'>
						{!!loading && <Loader size={15} strokeWidth={2.5} className='animate-spin' />}
						{!loading && startIcon}
						{content}
						{children}
						{endIcon}
					</span>
				</motion.button>

				{/* Disabled Popover */}
				{canShowPopover && (
					<Popover
						anchorRef={buttonRef}
						open={popoverOpen}
						onClose={popoverCloseHandler}
						placement='top-center'
						className='flex items-center justify-center'
					>
						<div className='select-none min-h-6 min-w-37.5 px-2 py-1 text-center text-xs font-medium flex items-center justify-center rounded-lg border border-danger/25 bg-danger/10 text-danger shadow-sm'>
							{disabledMessage || ''}
						</div>
					</Popover>
				)}
			</div>
		</div>
	);
};

'use client';

import { useEffect, useState } from 'react';

import type { HTMLMotionProps, Transition } from 'framer-motion';
import { motion } from 'framer-motion';
import type { LucideIcon, LucideProps } from 'lucide-react';
import { RefreshCw } from 'lucide-react';

import type { PrimaryTooltipProps } from '@/components/atom';
import { DateTime, PrimaryTooltip } from '@/components/atom';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type RefreshButtonSize = 'sm' | 'md' | 'lg';

export type RefreshButtonVariant = 'soft' | 'ghost' | 'solid';

export type RefreshButtonProps = {
	boxProps?: HTMLMotionProps<'button'>;
	onRefresh?: () => void;
	onReload?: () => void;
	onClick?: () => void;
	loading?: boolean;
	disabled?: boolean;
	label?: string;
	/** Last successful read — pass `query.dataUpdatedAt` straight through; anything unset hides the caption. */
	updatedAt?: number | string | Date | null;
	updatedAtLabel?: string;
	tooltip?: React.ReactNode;
	tooltipProps?: Omit<PrimaryTooltipProps, 'content' | 'children'>;
	icon?: LucideIcon;
	iconProps?: Omit<LucideProps, 'ref'>;
	size?: RefreshButtonSize;
	variant?: RefreshButtonVariant;
	busyLabel?: string;
};

// ─── Helpers ────────────────────────────────────────────────────────────────

// A never-fetched TanStack query reports `dataUpdatedAt: 0`, so a non-positive instant is "no time yet".
const resolveTimestamp = (value: RefreshButtonProps['updatedAt']): number | null => {
	if (value === null || value === undefined || value === '') return null;

	const date =
		value instanceof Date ? value : new Date(typeof value === 'number' && value < 1e12 ? value * 1000 : value);
	const time = date.getTime();

	return Number.isNaN(time) || time <= 0 ? null : time;
};

const resolveRelativeUpdateDelay = (timestamp: number, relativeTo: number): number => {
	const elapsed = Math.abs(relativeTo - timestamp);

	if (elapsed < 60_000) return 10_000;
	if (elapsed < 3_600_000) return 30_000;
	if (elapsed < 86_400_000) return 300_000;
	if (elapsed < 2_592_000_000) return 3_600_000;
	return 86_400_000;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const RefreshButton: React.FC<RefreshButtonProps> = ({
	boxProps,
	onRefresh,
	onReload,
	onClick,
	loading = false,
	disabled = false,
	label,
	updatedAt,
	updatedAtLabel = 'آخرین دریافت:',
	tooltip,
	tooltipProps,
	icon: Icon = RefreshCw,
	iconProps,
	size = 'md',
	variant = 'soft',
	busyLabel = 'در حال دریافت اطلاعات',
}) => {
	// ─── State ────────────────────────────────────────────────────────────────

	const [turns, setTurns] = useState(0);
	const [relativeTo, setRelativeTo] = useState(() => Date.now());

	// ─── Computed ─────────────────────────────────────────────────────────────

	const timestamp = resolveTimestamp(updatedAt);
	const effectiveRelativeTo = timestamp ? Math.max(relativeTo, timestamp) : relativeTo;
	const title = label ?? (timestamp ? 'به‌روزرسانی داده‌ها' : undefined);
	const iconOnly = !title;

	const sizeMap: Record<
		RefreshButtonSize,
		{ box: string; shell: string; tile: string; radius: string; title: string; meta: string; icon: number }
	> = {
		sm: {
			box: 'size-8',
			shell: 'min-h-9 gap-2 ps-1.5 pe-2.5',
			tile: 'size-6 rounded',
			radius: 'rounded-md',
			title: 'text-[11px]',
			meta: 'text-[10px]',
			icon: 13,
		},
		md: {
			box: 'size-10',
			shell: 'min-h-11.5 gap-2.5 ps-2 pe-3.5',
			tile: 'size-8 rounded-full',
			radius: 'rounded-md',
			title: 'text-xs',
			meta: 'text-[11px]',
			icon: 16,
		},
		lg: {
			box: 'size-12',
			shell: 'min-h-13 gap-3 ps-2.5 pe-4',
			tile: 'size-9 rounded-full',
			radius: 'rounded-lg',
			title: 'text-sm',
			meta: 'text-xs',
			icon: 18,
		},
	};

	const variantMap: Record<RefreshButtonVariant, { rest: string; busy: string; tile: string; meta: string }> = {
		soft: {
			rest: 'border-divider/35 bg-surface-primary text-text-primary shadow-xs hover:border-primary/35 hover:bg-primary/5 hover:shadow-sm',
			busy: 'border-primary/30 bg-primary/5 text-primary',
			tile: 'bg-primary/10 text-primary ring-1 ring-inset ring-primary/15 group-hover/refresh:bg-primary/15',
			meta: 'text-text-tertiary',
		},
		ghost: {
			rest: 'border-transparent bg-transparent text-text-secondary hover:bg-primary/8 hover:text-primary',
			busy: 'border-transparent bg-primary/8 text-primary',
			tile: 'bg-primary/10 text-primary group-hover/refresh:bg-primary/15',
			meta: 'text-text-tertiary',
		},
		solid: {
			rest: 'border-transparent bg-primary text-on-primary shadow-xs hover:bg-primary-hover hover:shadow-sm',
			busy: 'border-transparent bg-primary text-on-primary',
			tile: 'bg-current/15',
			meta: 'text-current/70',
		},
	};

	const refreshHandler = onRefresh ?? onReload ?? onClick;

	const style = sizeMap[size];
	const tone = variantMap[variant];
	const busy = loading;
	const isDisabled = disabled || busy || !refreshHandler;
	const accessibleName = title ?? (typeof tooltip === 'string' ? tooltip : 'دریافت دوباره');

	// Linear + infinite while fetching; a single eased turn as click acknowledgement otherwise.
	const spinTransition: Transition = { duration: 0.85, ease: 'linear', repeat: Infinity };
	const settleTransition: Transition = motionPresets.transition(motionPresets.DURATION.slow);

	// ─── Effects ──────────────────────────────────────────────────────────────

	// Keep this leaf current without making its table/page subscribe to a clock. Older timestamps need fewer updates.
	useEffect(() => {
		if (!timestamp) return;

		let timeout: ReturnType<typeof setTimeout> | undefined;

		const scheduleUpdate = (now: number) => {
			timeout = setTimeout(updateHandler, resolveRelativeUpdateDelay(timestamp, now));
		};

		const updateHandler = () => {
			if (timeout) clearTimeout(timeout);
			const now = Date.now();
			setRelativeTo(now);
			scheduleUpdate(now);
		};

		const visibilityChangeHandler = () => {
			if (document.visibilityState === 'visible') updateHandler();
		};

		scheduleUpdate(Date.now());
		document.addEventListener('visibilitychange', visibilityChangeHandler);
		window.addEventListener('focus', updateHandler);

		return () => {
			if (timeout) clearTimeout(timeout);
			document.removeEventListener('visibilitychange', visibilityChangeHandler);
			window.removeEventListener('focus', updateHandler);
		};
	}, [timestamp]);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const clickHandler = () => {
		if (isDisabled) return;
		setTurns((current) => current + 1);
		refreshHandler?.();
	};

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const button = (
		<motion.button
			{...boxProps}
			type='button'
			disabled={isDisabled}
			aria-busy={busy}
			aria-label={accessibleName}
			onClick={clickHandler}
			className={cn(
				'group/refresh relative inline-flex shrink-0 cursor-pointer select-none items-center border',
				'transition-[background-color,border-color,color,box-shadow] duration-200 ease-premium',
				'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
				'disabled:cursor-default disabled:shadow-none',
				disabled && !busy && 'opacity-45',
				style.radius,
				iconOnly ? cn(style.box, 'justify-center') : cn(style.shell, 'justify-start'),
				busy ? tone.busy : tone.rest,
				boxProps?.className,
			)}
			whileHover={!isDisabled ? motionPresets.hoverLift : undefined}
			whileTap={!isDisabled ? motionPresets.tap : undefined}
		>
			<motion.span
				aria-hidden
				className={cn(
					'flex shrink-0 items-center justify-center transition-colors duration-200',
					!iconOnly && cn(style.tile, tone.tile),
				)}
				animate={{ rotate: busy ? turns * 360 + 360 : turns * 360 }}
				transition={busy ? spinTransition : settleTransition}
			>
				<Icon {...iconProps} size={iconProps?.size ?? style.icon} strokeWidth={iconProps?.strokeWidth ?? 2} />
			</motion.span>

			{title && (
				<span className='flex min-w-0 flex-col items-start gap-px text-start'>
					<span className={cn('truncate font-semibold leading-none', style.title)}>{title}</span>
					{timestamp && (
						<span className={cn('flex items-center gap-1 font-light leading-none', style.meta, tone.meta)}>
							<span>{updatedAtLabel}</span>
							<DateTime
								boxProps={{ className: 'leading-none' }}
								value={timestamp}
								format='relative'
								relativeTo={effectiveRelativeTo}
							/>
						</span>
					)}
				</span>
			)}

			<span className='sr-only' aria-live='polite'>
				{busy ? busyLabel : ''}
			</span>
		</motion.button>
	);

	// ─── Render ───────────────────────────────────────────────────────────────

	// A visible title already names the action and dates the data, so the hover card would only repeat it.
	if (!iconOnly) return button;

	return (
		<PrimaryTooltip
			{...tooltipProps}
			content={tooltip ?? 'دریافت دوباره'}
			boxProps={{
				...tooltipProps?.boxProps,
				className: cn('shrink-0', tooltipProps?.boxProps?.className),
			}}
			contentProps={{
				...tooltipProps?.contentProps,
				className: cn(
					'rounded-lg border border-divider/40 bg-surface-primary px-2.5 py-1.5 text-xs text-text-primary shadow-sm',
					tooltipProps?.contentProps?.className,
				),
			}}
		>
			{button}
		</PrimaryTooltip>
	);
};

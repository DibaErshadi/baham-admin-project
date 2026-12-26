'use client';

import { useId } from 'react';

import { motion } from 'framer-motion';

import type { PureTabProps } from '@/components/atom';
import { PureTab, StatusBadge } from '@/components/atom';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PrimaryTabVariant = 'underline' | 'pill' | 'segment';
export type PrimaryTabSize = 'sm' | 'md' | 'lg';

export type PrimaryTabItem = {
	label: React.ReactNode;
	icon?: React.ReactNode;
	badge?: React.ReactNode;
	disabled?: boolean;
};

export type PrimaryTabProps = Omit<
	PureTabProps,
	| 'headers'
	| 'headerClass'
	| 'headerBgColor'
	| 'headerItemClass'
	| 'headerItemActiveClass'
	| 'headerItemDeactiveClass'
	| 'disabledIndexes'
> & {
	headers?: (string | PrimaryTabItem)[];
	variant?: PrimaryTabVariant;
	size?: PrimaryTabSize;
	fullWidth?: boolean;
};

// ─── Style Maps ───────────────────────────────────────────────────────────────

const sizeMap: Record<PrimaryTabSize, { item: string; gap: string }> = {
	sm: { item: 'px-3 py-1.5 text-xs', gap: 'gap-1' },
	md: { item: 'px-4 py-2 text-sm', gap: 'gap-1.5' },
	lg: { item: 'px-5 py-3 text-base', gap: 'gap-2' },
};

const listMap: Record<PrimaryTabVariant, string> = {
	underline: 'flex items-center border-b border-divider/30',
	pill: 'flex items-center',
	segment: 'flex items-center rounded-xl bg-surface-tertiary p-1',
};

const itemMap: Record<PrimaryTabVariant, string> = {
	underline: 'rounded-t-lg',
	pill: 'rounded-lg',
	segment: 'rounded-lg',
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryTab: React.FC<PrimaryTabProps> = ({
	children,
	boxProps,
	//
	headers = [],
	variant = 'underline',
	size = 'md',
	fullWidth = true,
	//
	bodyClass = '',
	...props
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	// One `layoutId` per instance, so two tab bars on a page do not share an indicator.
	const indicatorId = useId();
	const dims = sizeMap[size];

	const items: PrimaryTabItem[] = headers.map((header) => (typeof header === 'string' ? { label: header } : header));

	const disabledIndexes = items.reduce<number[]>((result, item, i) => {
		if (item.disabled) result.push(i);
		return result;
	}, []);

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const renderIndicator = (isActive: boolean) => {
		if (!isActive) return null;

		if (variant === 'underline')
			return (
				<motion.span
					layoutId={indicatorId}
					transition={motionPresets.SPRING}
					className='absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary'
				/>
			);

		return (
			<motion.span
				layoutId={indicatorId}
				transition={motionPresets.SPRING}
				className={cn(
					'absolute inset-0 rounded-lg',
					variant === 'pill' ? 'bg-primary/10' : 'bg-surface-primary shadow-xs',
				)}
			/>
		);
	};

	const renderHeader = (item: PrimaryTabItem, isActive: boolean) => (
		<>
			{renderIndicator(isActive)}

			<span className={cn('relative flex items-center justify-center', dims.gap)}>
				{item.icon}
				{item.label}
				{item.badge !== undefined && item.badge !== null && (
					<StatusBadge label={item.badge} tone={isActive ? 'primary' : 'neutral'} size='sm' />
				)}
			</span>
		</>
	);

	const headerRenderers = items.map((item) => (isActive: boolean) => renderHeader(item, isActive));

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<PureTab
			{...props}
			boxProps={boxProps}
			headers={headerRenderers}
			disabledIndexes={disabledIndexes}
			headerClass={cn(listMap[variant], variant === 'segment' ? 'gap-1' : 'gap-2')}
			headerItemClass={cn(
				'relative cursor-pointer select-none font-medium',
				dims.item,
				itemMap[variant],
				fullWidth && 'grow',
				'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45',
			)}
			headerItemActiveClass='text-primary'
			headerItemDeactiveClass='text-text-tertiary hover:text-text-secondary'
			bodyClass={cn('pt-4', bodyClass)}
		>
			{children}
		</PureTab>
	);
};

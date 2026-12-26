'use client';

import type React from 'react';

import { motion, useReducedMotion } from 'framer-motion';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type VerticalTimelineTone = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'neutral';

export type VerticalTimelineItem = {
	id?: string;
	title: React.ReactNode;
	description?: React.ReactNode;
	meta?: React.ReactNode;
	extra?: React.ReactNode;
	content?: React.ReactNode;
	tone?: VerticalTimelineTone;
};

export type VerticalTimelineProps = {
	boxProps?: React.ComponentProps<'ol'>;
	//
	items: (VerticalTimelineItem | undefined | false)[];
	size?: 'sm' | 'md';
	connector?: boolean;
	animate?: boolean;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const VerticalTimeline: React.FC<VerticalTimelineProps> = ({
	boxProps,
	//
	items,
	size = 'md',
	connector = true,
	animate = true,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const reduceMotion = useReducedMotion();
	const motionOn = animate && !reduceMotion;

	const sizeMap: Record<NonNullable<VerticalTimelineProps['size']>, Record<string, string>> = {
		sm: {
			row: 'gap-2.5 pb-4',
			rail: 'w-3',
			dot: 'size-2.5',
			title: 'text-xs',
			description: 'text-[11px]',
		},
		md: {
			row: 'gap-3 pb-5',
			rail: 'w-3.5',
			dot: 'size-3',
			title: 'text-sm',
			description: 'text-xs',
		},
	};

	const dotMap: Record<VerticalTimelineTone, string> = {
		primary: 'bg-primary ring-primary/15',
		secondary: 'bg-secondary ring-secondary/15',
		success: 'bg-success-fill ring-success/15',
		danger: 'bg-danger-fill ring-danger/15',
		warning: 'bg-warning-fill ring-warning/15',
		info: 'bg-info-fill ring-info/15',
		neutral: 'bg-divider ring-divider/30',
	};

	const titleMap: Record<VerticalTimelineTone, string> = {
		primary: 'text-primary',
		secondary: 'text-secondary',
		success: 'text-success',
		danger: 'text-danger',
		warning: 'text-warning',
		info: 'text-info',
		neutral: 'text-text-secondary',
	};

	const sz = sizeMap[size];
	const filteredItems = (items || []).filter((item) => !!item);
	const lastIndex = filteredItems.length - 1;

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const renderItem = (item: VerticalTimelineItem, index: number) => {
		const tone = item.tone ?? 'primary';
		const isLast = index === lastIndex;

		return (
			<motion.li
				key={item.id ?? index}
				variants={motionOn ? motionPresets.staggerItem() : undefined}
				className={cn('grid grid-cols-[auto_minmax(0,1fr)] last:pb-0', sz.row)}
				data-tone={tone}
			>
				<div className={cn('relative flex shrink-0 justify-center', sz.rail)}>
					{connector && !isLast && (
						<span aria-hidden='true' className='absolute inset-y-0 top-2 w-px rounded-full bg-divider/25' />
					)}
					<span
						aria-hidden='true'
						className={cn(
							'relative z-10 mt-1 shrink-0 rounded-full ring-4 transition-colors duration-300 ease-premium',
							sz.dot,
							dotMap[tone],
						)}
					/>
				</div>

				<div className='min-w-0'>
					<div className='flex flex-col gap-2 xs:flex-row xs:items-start xs:justify-between xs:gap-3'>
						<div className='min-w-0'>
							<div dir='ltr' className={cn('break-all font-semibold text-end', sz.title, titleMap[tone])}>
								{item.title}
							</div>
							{!!item.description && (
								<div className={cn('mt-0.5 text-text-tertiary', sz.description)}>{item.description}</div>
							)}
						</div>

						<div className='flex shrink-0 items-center gap-2'>
							{!!item.extra && <span className='min-w-0'>{item.extra}</span>}
							{!!item.meta && <span className={cn('text-text-tertiary', sz.description)}>{item.meta}</span>}
						</div>
					</div>

					{!!item.content && <div className='mt-2'>{item.content}</div>}
				</div>
			</motion.li>
		);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<motion.ol
			{...(boxProps as React.ComponentProps<typeof motion.ol>)}
			variants={motionOn ? motionPresets.staggerContainer() : undefined}
			initial={motionOn ? 'hidden' : false}
			animate={motionOn ? 'visible' : false}
			className={cn('flex flex-col', boxProps?.className)}
		>
			{filteredItems.map(renderItem)}
		</motion.ol>
	);
};

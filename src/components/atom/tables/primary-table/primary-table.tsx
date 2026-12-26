'use client';

import React, { useCallback, useMemo } from 'react';

import { motion } from 'framer-motion';
import { ArrowLeftRight, CloudAlert, Loader } from 'lucide-react';

import type { SimplePaginationProps } from '@/components/atom';
import { PrimarySkeleton, SimplePagination } from '@/components/atom';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

export type PrimaryTableProps<B = unknown, H = string | React.ReactNode> = {
	boxProps?: React.ComponentProps<'div'>;
	tableProps?: React.ComponentProps<'table'>;
	header?: React.ReactNode;

	loading?: boolean;
	refreshing?: boolean;
	failedContent?: React.ReactNode;
	emptyContent?: React.ReactNode;
	emptyIcon?: React.ReactNode;

	headerData?: H[];
	headerRender?: (item: H, index: number) => React.ReactNode;
	headerProps?: React.ComponentProps<'thead'>;

	bodyData?: B[];
	bodyRender?: (item: B, index: number) => React.ReactNode;
	bodyProps?: React.ComponentProps<'tbody'>;
	rowKeyExtractor?: (item: B, index: number) => string | number;

	footer?: React.ReactNode;
	footerProps?: React.ComponentProps<'div'>;
	paginationProps?: SimplePaginationProps;
};

export const PrimaryTable = <B = unknown, H = string | React.ReactNode>({
	boxProps,
	tableProps,
	header,

	loading = false,
	refreshing = false,
	failedContent,
	emptyContent = 'هیچ داده‌ای یافت نشد',
	emptyIcon,

	headerData = [],
	headerRender,
	headerProps,

	bodyData = [],
	bodyRender,
	bodyProps,
	rowKeyExtractor,

	footer,
	footerProps,
	paginationProps,
}: PrimaryTableProps<B, H>) => {
	// ─── Render Helpers ──────────────────────────────────────────────────

	const renderHeaderCell = useCallback(
		(item: H, index: number): React.ReactNode => {
			if (headerRender) return headerRender(item, index);
			if (typeof item === 'string' || typeof item === 'number') {
				return <span className='font-semibold tracking-wide'>{item}</span>;
			}
			return item as React.ReactNode;
		},
		[headerRender],
	);

	const renderBodyRow = useCallback(
		(item: B, index: number): React.ReactNode => {
			if (!bodyRender) {
				return (
					<tr key={index}>
						<td colSpan={headerData.length} className='px-5 py-4 text-center text-sm text-text-secondary'>
							Body render function is required
						</td>
					</tr>
				);
			}
			return bodyRender(item, index);
		},
		[bodyRender, headerData.length],
	);

	const renderSkeletonRows = useCallback((): React.ReactNode => {
		const rowCount = bodyData?.length || 5;
		return Array.from({ length: rowCount }).map((_, rowIndex) => (
			<tr key={`skeleton-${rowIndex}`}>
				{headerData.map((_, colIndex) => (
					<td key={`skeleton-cell-${rowIndex}-${colIndex}`} className='border-b border-divider/20'>
						<div className='flex items-center min-h-13 px-5'>
							<PrimarySkeleton
								boxProps={{
									className: cn(
										'h-2.5 rounded-full',
										colIndex === 0 ? 'w-3/5' : colIndex % 3 === 1 ? 'w-2/5' : 'w-2/3',
									),
								}}
							/>
						</div>
					</td>
				))}
			</tr>
		));
	}, [bodyData?.length, headerData]);

	const renderEmptyState = useCallback(
		(): React.ReactNode => (
			<tr>
				<td colSpan={Math.max(headerData.length, 1)} className='px-5 py-20'>
					<motion.div
						variants={motionPresets.staggerContainer(0.08)}
						initial='hidden'
						animate='visible'
						className='flex flex-col items-center justify-center gap-4'
					>
						<motion.div
							variants={motionPresets.scaleIn(0, motionPresets.DURATION.slow, 0.8)}
							className='p-4 rounded-2xl bg-primary/5 border border-primary/20'
						>
							{emptyIcon || <CloudAlert size={32} strokeWidth={1.5} className='text-primary/50' />}
						</motion.div>
						<motion.div variants={motionPresets.staggerItem()} className='text-sm text-text-tertiary font-light'>
							{emptyContent}
						</motion.div>
					</motion.div>
				</td>
			</tr>
		),
		[emptyContent, emptyIcon, headerData.length],
	);

	const hasFooter = useMemo(() => footer || !!paginationProps?.total, [footer, paginationProps?.total]);
	const hasMobileOverflowHint = headerData.length > 3;

	return (
		<div {...boxProps} aria-busy={loading || refreshing} className={cn('w-full', boxProps?.className)}>
			{/* ─── Table Outer Wrapper ─── */}
			<motion.div
				variants={motionPresets.fadeUp(0.05, motionPresets.DURATION.slow, motionPresets.DISTANCE.sm)}
				initial='hidden'
				animate='visible'
				className='w-full overflow-hidden rounded-xl border border-divider/20 bg-surface-primary shadow-sm'
			>
				{header && (
					<div className='border-b border-divider/20 bg-surface-secondary/60 px-3 py-4 sm:px-4 sm:py-5'>{header}</div>
				)}
				{refreshing && (
					<div role='status' className='flex items-center justify-end gap-2 px-4 py-2 text-xs text-text-tertiary'>
						<Loader aria-hidden='true' size={14} className='animate-spin' />
						در حال به‌روزرسانی…
					</div>
				)}
				{!loading && bodyData.length > 0 && failedContent}
				{hasMobileOverflowHint && (
					<div className='flex items-center gap-2 border-b border-divider/25 bg-surface-secondary/60 px-4 py-2 text-[11px] text-text-tertiary md:hidden'>
						<ArrowLeftRight aria-hidden='true' size={14} className='shrink-0 text-primary' />
						<span>برای مشاهده ستون‌های بیشتر، جدول را افقی بکشید.</span>
					</div>
				)}

				{/* ─── Scroll Container (Fixed RTL horizontal ghost scroll) ─── */}
				<div
					role={hasMobileOverflowHint ? 'region' : undefined}
					aria-label={hasMobileOverflowHint ? 'جدول داده‌ها با قابلیت پیمایش افقی' : undefined}
					tabIndex={hasMobileOverflowHint ? 0 : undefined}
					className='w-full overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/35'
				>
					<table
						{...tableProps}
						className={cn('w-full table-auto border-separate border-spacing-0 align-middle', tableProps?.className)}
					>
						{/* ─── Header ─── */}
						{/* The header band is a tint of the page ground, so the column labels read as chrome and
						    the white rows below read as the data. */}
						{headerData.length > 0 && (
							<thead {...headerProps} className={cn('bg-surface-secondary/50', headerProps?.className)}>
								<tr>
									{headerData.map((item, index) => (
										<th
											key={`header-cell-${index}`}
											className='whitespace-nowrap border-b border-divider/25 px-4 py-3 text-right text-xs font-semibold text-text-secondary'
										>
											{renderHeaderCell(item, index)}
										</th>
									))}
								</tr>
							</thead>
						)}

						{/* ─── Body ─── */}
						<tbody
							{...bodyProps}
							className={cn(
								'[&>tr]:transition-colors [&>tr]:duration-150',
								'[&>tr:hover]:bg-primary/5',
								!loading && bodyData.length > 0 && 'animate-rows',
								// ایجاد خط جداکننده به صورت دستی به دلیل ساختار border-separate
								'[&>tr>td]:border-b [&>tr>td]:border-divider/20 [&>tr:last-child>td]:border-b-0',
								bodyProps?.className,
							)}
						>
							{loading ? (
								renderSkeletonRows()
							) : bodyData.length === 0 && failedContent ? (
								<tr>
									<td colSpan={Math.max(headerData.length, 1)}>{failedContent}</td>
								</tr>
							) : bodyData.length === 0 ? (
								renderEmptyState()
							) : (
								<>
									{bodyData.map((item, index) => {
										const key = rowKeyExtractor ? rowKeyExtractor(item, index) : index;
										return <React.Fragment key={key}>{renderBodyRow(item, index)}</React.Fragment>;
									})}
								</>
							)}
						</tbody>
					</table>
				</div>

				{/* ─── Footer ─── */}
				{hasFooter && (
					<div
						{...footerProps}
						className={cn(
							'border-t border-divider/20 bg-surface-primary px-4 py-2.5 min-h-11 flex flex-wrap items-center justify-between gap-x-4 gap-y-2',
							footerProps?.className,
						)}
					>
						{footer}
						<SimplePagination
							{...paginationProps}
							boxProps={{
								...paginationProps?.boxProps,
								className: cn(
									paginationProps?.boxProps?.className,
									loading && 'pointer-events-none opacity-50',
									'grow',
								),
							}}
						/>
					</div>
				)}
			</motion.div>
		</div>
	);
};

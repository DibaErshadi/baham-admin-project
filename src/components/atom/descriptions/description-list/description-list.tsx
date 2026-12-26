'use client';

import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

import { CopyButton } from '../../buttons/copy-button/copy-button';

// ─── Types ──────────────────────────────────────────────────────────────────

export type DescriptionItem = {
	label: React.ReactNode;
	value: React.ReactNode;
	icon?: LucideIcon;
	dir?: 'ltr' | 'rtl';
	copyable?: boolean;
	copyValue?: string;
	fullWidth?: boolean;
	hideInEmpty?: boolean;
	hide?: boolean;
};

export type DescriptionListProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	items: DescriptionItem[];
	columns?: 1 | 2 | 3;
	layout?: 'row' | 'stack';
};

// ─── Component ──────────────────────────────────────────────────────────────

export const DescriptionList: React.FC<DescriptionListProps> = ({
	boxProps,
	//
	items = [],
	columns = 2,
	layout = 'row',
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const columnsMap: Record<NonNullable<DescriptionListProps['columns']>, string> = {
		1: 'grid-cols-1',
		2: 'grid-cols-1 md:grid-cols-2',
		3: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3',
	};
	const fullWidthMap: Record<NonNullable<DescriptionListProps['columns']>, string> = {
		1: 'col-span-1',
		2: 'md:col-span-2',
		3: 'sm:col-span-2 xl:col-span-3',
	};

	const isStack = layout === 'stack';

	// ─── Render Helpers ──────────────────────────────────────────────────────

	const resolveCopyValue = (item: DescriptionItem): string => {
		if (item.copyValue) return item.copyValue;
		if (typeof item.value === 'string' || typeof item.value === 'number') return String(item.value);
		return '';
	};

	const renderItem = (item: DescriptionItem, index: number) => {
		const Icon = item.icon;
		const copyValue = resolveCopyValue(item);

		if (item?.hide) return;
		if (item?.hideInEmpty && !item?.value) return;

		return (
			<div
				key={index}
				className={cn(
					'group/desc min-w-0 border-b border-divider/25 px-1 py-3.5',
					isStack ? 'flex flex-col gap-2' : 'flex items-center justify-between gap-4',
					item.fullWidth && fullWidthMap[columns],
				)}
			>
				<span className='flex shrink-0 items-center gap-2 text-xs font-medium text-text-tertiary transition-colors group-hover/desc:text-text-secondary'>
					{Icon && <Icon size={15} strokeWidth={1.6} className='shrink-0 text-secondary' />}
					{item.label}
				</span>

				<span className='flex min-w-0 items-center gap-2'>
					<span
						className={cn(
							'truncate text-sm font-medium text-text-primary',
							item.dir === 'ltr' && 'dir-ltr text-right',
							item.dir === 'rtl' && 'dir-rtl',
						)}
					>
						{item.value}
					</span>

					{item.copyable && !!copyValue && (
						<CopyButton value={copyValue} boxProps={{ className: 'p-1 hover:bg-secondary/10 hover:text-secondary' }} />
					)}
				</span>
			</div>
		);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn('grid gap-x-8', columnsMap[columns], boxProps?.className)}>
			{items.map(renderItem)}
		</div>
	);
};

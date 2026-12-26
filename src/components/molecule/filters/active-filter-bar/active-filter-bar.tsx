'use client';

import { PrimaryButton, PrimaryTag } from '@/components/atom';
import { cn } from '@/lib/utils';

export type ActiveFilter = { id: string; label: string; value: React.ReactNode };

export type ActiveFilterBarProps = {
	boxProps?: React.ComponentProps<'div'>;
	filters: ActiveFilter[];
	onRemove: (id: string) => void;
	onClear: () => void;
	clearLabel?: string;
};

export const ActiveFilterBar: React.FC<ActiveFilterBarProps> = ({
	boxProps,
	filters,
	onRemove,
	onClear,
	clearLabel = 'پاک‌کردن همه',
}) => {
	if (filters.length === 0) return null;

	return (
		<div
			{...boxProps}
			aria-label='فیلترهای فعال'
			className={cn(
				'flex flex-wrap items-center gap-2 rounded-xl border border-divider/30 bg-surface-secondary p-3',
				boxProps?.className,
			)}
		>
			{filters.map((filter) => (
				<PrimaryTag
					key={filter.id}
					removeLabel={`حذف فیلتر ${filter.label}`}
					tone='primary'
					onRemove={() => onRemove(filter.id)}
				>
					<span className='text-text-secondary'>{filter.label}:</span> {filter.value}
				</PrimaryTag>
			))}
			<PrimaryButton
				className='ms-auto'
				color='neutral'
				content={clearLabel}
				size='xs'
				variant='link'
				onClick={onClear}
			/>
		</div>
	);
};

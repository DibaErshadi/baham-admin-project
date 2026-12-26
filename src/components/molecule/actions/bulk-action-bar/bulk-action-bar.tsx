'use client';

import type { LucideIcon } from 'lucide-react';

import type { ButtonColor, ButtonVariant } from '@/components/atom';
import { PrimaryButton } from '@/components/atom';
import { cn } from '@/lib/utils';

export type BulkAction = {
	id: string;
	label: string;
	Icon?: LucideIcon;
	color?: ButtonColor;
	variant?: ButtonVariant;
	disabled?: boolean;
	onClick: () => void;
};

export type BulkActionBarProps = {
	boxProps?: React.ComponentProps<'div'>;
	selectedCount: number;
	actions: BulkAction[];
	onClear: () => void;
	clearLabel?: string;
};

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
	boxProps,
	selectedCount,
	actions,
	onClear,
	clearLabel = 'لغو انتخاب',
}) => {
	if (selectedCount <= 0) return null;

	return (
		<div
			{...boxProps}
			className={cn(
				'flex flex-wrap items-center gap-2 rounded-xl border border-primary/25 bg-primary/8 p-3 shadow-sm',
				boxProps?.className,
			)}
		>
			<p aria-live='polite' className='me-auto text-sm font-semibold text-text-primary'>
				{selectedCount.toLocaleString('fa-IR')} مورد انتخاب شده
			</p>
			{actions.map(({ id, label, Icon, onClick, color = 'primary', variant = 'outline', disabled }) => (
				<PrimaryButton
					key={id}
					color={color}
					content={label}
					disabled={disabled}
					size='sm'
					startIcon={Icon ? <Icon aria-hidden='true' size={15} /> : undefined}
					variant={variant}
					onClick={onClick}
				/>
			))}
			<PrimaryButton color='neutral' content={clearLabel} size='sm' variant='ghost' onClick={onClear} />
		</div>
	);
};

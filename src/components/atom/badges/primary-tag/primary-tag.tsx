'use client';

import { X } from 'lucide-react';

import { cn } from '@/lib/utils';

export type PrimaryTagTone =
	| 'primary'
	| 'secondary'
	| 'tertiary'
	| 'success'
	| 'danger'
	| 'warning'
	| 'info'
	| 'neutral';
export type PrimaryTagVariant = 'soft' | 'outline' | 'solid';
export type PrimaryTagSize = 'sm' | 'md';

export type PrimaryTagProps = {
	boxProps?: React.ComponentProps<'span'>;
	children: React.ReactNode;
	tone?: PrimaryTagTone;
	variant?: PrimaryTagVariant;
	size?: PrimaryTagSize;
	disabled?: boolean;
	removeLabel?: string;
	onRemove?: () => void;
};

const softMap: Record<PrimaryTagTone, string> = {
	primary: 'border-primary/20 bg-primary/10 text-primary',
	secondary: 'border-secondary/20 bg-secondary/10 text-secondary',
	tertiary: 'border-tertiary/20 bg-tertiary/10 text-tertiary',
	success: 'border-success/20 bg-success/10 text-success',
	danger: 'border-danger/20 bg-danger/10 text-danger',
	warning: 'border-warning/20 bg-warning/10 text-warning',
	info: 'border-info/20 bg-info/10 text-info',
	neutral: 'border-divider/35 bg-surface-tertiary text-text-secondary',
};

const outlineMap: Record<PrimaryTagTone, string> = {
	primary: 'border-primary/45 text-primary',
	secondary: 'border-secondary/45 text-secondary',
	tertiary: 'border-tertiary/45 text-tertiary',
	success: 'border-success/45 text-success',
	danger: 'border-danger/45 text-danger',
	warning: 'border-warning/45 text-warning',
	info: 'border-info/45 text-info',
	neutral: 'border-divider/55 text-text-secondary',
};

const solidMap: Record<PrimaryTagTone, string> = {
	primary: 'border-primary bg-primary text-on-primary',
	secondary: 'border-secondary bg-secondary text-on-secondary',
	tertiary: 'border-tertiary bg-tertiary text-on-tertiary',
	success: 'border-success-fill bg-success-fill text-on-success',
	danger: 'border-danger-fill bg-danger-fill text-on-danger',
	warning: 'border-warning-fill bg-warning-fill text-on-warning',
	info: 'border-info-fill bg-info-fill text-on-info',
	neutral: 'border-divider bg-divider text-on-neutral',
};

const sizeMap: Record<PrimaryTagSize, string> = {
	sm: 'min-h-6 gap-1 px-2 text-xs',
	md: 'min-h-8 gap-1.5 px-2.5 text-sm',
};

export const PrimaryTag: React.FC<PrimaryTagProps> = ({
	boxProps,
	children,
	tone = 'neutral',
	variant = 'soft',
	size = 'sm',
	disabled,
	removeLabel = 'حذف برچسب',
	onRemove,
}) => {
	const colorClass = variant === 'soft' ? softMap[tone] : variant === 'outline' ? outlineMap[tone] : solidMap[tone];

	return (
		<span
			{...boxProps}
			className={cn(
				'inline-flex w-fit items-center rounded-full border font-medium transition-[background-color,border-color,color,opacity] duration-200',
				sizeMap[size],
				colorClass,
				disabled && 'opacity-50',
				boxProps?.className,
			)}
		>
			<span>{children}</span>
			{onRemove && (
				<button
					aria-label={removeLabel}
					className='-me-1 inline-flex size-5 items-center justify-center rounded-full transition-[background-color,color] duration-200 hover:bg-current/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 disabled:pointer-events-none'
					disabled={disabled}
					type='button'
					onClick={(event) => {
						event.stopPropagation();
						onRemove();
					}}
				>
					<X aria-hidden='true' size={13} strokeWidth={2.2} />
				</button>
			)}
		</span>
	);
};

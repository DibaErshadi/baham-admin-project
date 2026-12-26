'use client';

import type { LucideIcon } from 'lucide-react';
import { CircleAlert, Info, TriangleAlert, X } from 'lucide-react';

import { cn } from '@/lib/utils';

export type PrimaryCalloutTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export type PrimaryCalloutProps = {
	boxProps?: React.ComponentProps<'div'>;
	tone?: PrimaryCalloutTone;
	title?: React.ReactNode;
	children: React.ReactNode;
	icon?: LucideIcon;
	action?: React.ReactNode;
	dismissLabel?: string;
	onDismiss?: () => void;
};

const toneMap: Record<PrimaryCalloutTone, string> = {
	neutral: 'border-divider/40 bg-surface-secondary text-text-secondary',
	info: 'border-info/30 bg-info/10 text-info',
	success: 'border-success/30 bg-success/10 text-success',
	warning: 'border-warning/30 bg-warning/10 text-warning',
	danger: 'border-danger/30 bg-danger/10 text-danger',
};

const iconMap: Record<PrimaryCalloutTone, LucideIcon> = {
	neutral: Info,
	info: Info,
	success: CircleAlert,
	warning: TriangleAlert,
	danger: CircleAlert,
};

export const PrimaryCallout: React.FC<PrimaryCalloutProps> = ({
	boxProps,
	tone = 'info',
	title,
	children,
	icon,
	action,
	dismissLabel = 'بستن پیام',
	onDismiss,
}) => {
	const Icon = icon ?? iconMap[tone];

	return (
		<div
			{...boxProps}
			className={cn('flex gap-3 rounded-xl border p-4', toneMap[tone], boxProps?.className)}
			role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
		>
			<Icon aria-hidden='true' className='mt-0.5 size-5 shrink-0' strokeWidth={1.8} />
			<div className='min-w-0 flex-1'>
				{title && <div className='font-semibold text-text-primary'>{title}</div>}
				<div className={cn('text-sm', title && 'mt-1')}>{children}</div>
				{action && <div className='mt-3'>{action}</div>}
			</div>
			{onDismiss && (
				<button
					aria-label={dismissLabel}
					className='inline-flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 hover:bg-current/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45'
					type='button'
					onClick={onDismiss}
				>
					<X aria-hidden='true' size={16} />
				</button>
			)}
		</div>
	);
};

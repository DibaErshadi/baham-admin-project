import type { LucideIcon } from 'lucide-react';
import { Bell } from 'lucide-react';

import { DateTime } from '@/components/atom';
import { cn } from '@/lib/utils';

export type NotificationTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export type NotificationItemProps = {
	boxProps?: React.ComponentProps<'article'>;
	title: React.ReactNode;
	description?: React.ReactNode;
	time?: number | string | Date | null;
	read?: boolean;
	tone?: NotificationTone;
	Icon?: LucideIcon;
	actions?: React.ReactNode;
	onOpen?: () => void;
};

const toneMap: Record<NotificationTone, string> = {
	neutral: 'bg-surface-tertiary text-text-secondary',
	info: 'bg-info/10 text-info',
	success: 'bg-success/10 text-success',
	warning: 'bg-warning/10 text-warning',
	danger: 'bg-danger/10 text-danger',
};

export const NotificationItem: React.FC<NotificationItemProps> = ({
	boxProps,
	title,
	description,
	time,
	read = false,
	tone = 'neutral',
	Icon = Bell,
	actions,
	onOpen,
}) => {
	const content = (
		<>
			<span className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-xl', toneMap[tone])}>
				<Icon aria-hidden='true' size={19} strokeWidth={1.7} />
			</span>
			<span className='min-w-0 flex-1'>
				<span className='flex items-start gap-2'>
					<span className='min-w-0 flex-1 text-sm font-semibold text-text-primary'>{title}</span>
					{!read && (
						<span aria-label='خوانده‌نشده' className='mt-1.5 size-2 shrink-0 rounded-full bg-primary' role='status' />
					)}
				</span>
				{description && <span className='mt-1 block text-sm text-text-secondary'>{description}</span>}
				{time && (
					<DateTime
						boxProps={{ className: 'mt-1.5 block text-xs text-text-tertiary' }}
						format='relative'
						value={time}
					/>
				)}
			</span>
		</>
	);

	return (
		<article
			{...boxProps}
			className={cn(
				'rounded-xl border border-divider/30 bg-surface-primary p-3',
				!read && 'border-primary/25',
				boxProps?.className,
			)}
		>
			{onOpen ? (
				<button
					className='flex w-full items-start gap-3 rounded-lg text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45'
					type='button'
					onClick={onOpen}
				>
					{content}
				</button>
			) : (
				<div className='flex items-start gap-3'>{content}</div>
			)}
			{actions && (
				<div className='mt-3 flex flex-wrap justify-end gap-2 border-t border-divider/20 pt-3'>{actions}</div>
			)}
		</article>
	);
};

import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

export type SettingsRowProps = {
	boxProps?: React.ComponentProps<'div'>;
	label: React.ReactNode;
	description?: React.ReactNode;
	Icon?: LucideIcon;
	children: React.ReactNode;
};

export const SettingsRow: React.FC<SettingsRowProps> = ({ boxProps, label, description, Icon, children }) => (
	<div
		{...boxProps}
		className={cn(
			'flex flex-col gap-4 rounded-xl border border-divider/30 bg-surface-primary p-4 sm:flex-row sm:items-center',
			boxProps?.className,
		)}
	>
		<div className='flex min-w-0 flex-1 items-start gap-3'>
			{Icon && (
				<span className='inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
					<Icon aria-hidden='true' size={19} strokeWidth={1.7} />
				</span>
			)}
			<div className='min-w-0'>
				<div className='text-sm font-semibold text-text-primary'>{label}</div>
				{description && <div className='mt-1 text-sm text-text-secondary'>{description}</div>}
			</div>
		</div>
		<div className='shrink-0 sm:ms-4'>{children}</div>
	</div>
);

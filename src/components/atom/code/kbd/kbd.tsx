import { cn } from '@/lib/utils';

export type KbdProps = {
	boxProps?: React.ComponentProps<'span'>;
	keys: string[];
};

export const Kbd: React.FC<KbdProps> = ({ boxProps, keys }) => (
	<span
		{...boxProps}
		aria-label={keys.join(' + ')}
		className={cn('inline-flex items-center gap-1', boxProps?.className)}
	>
		{keys.map((key, index) => (
			<span className='contents' key={`${key}-${index}`}>
				{index > 0 && (
					<span aria-hidden='true' className='text-text-tertiary'>
						+
					</span>
				)}
				<kbd className='inline-flex min-h-6 min-w-6 items-center justify-center rounded-md border border-divider/45 bg-surface-secondary px-1.5 font-mono text-[11px] font-semibold text-text-secondary shadow-xs'>
					{key}
				</kbd>
			</span>
		))}
	</span>
);

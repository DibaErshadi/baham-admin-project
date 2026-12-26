import { cn } from '@/lib/utils';

export type FilterRowProps = {
	boxProps?: React.ComponentProps<'div'>;
	children: React.ReactNode;
};

export const FilterRow: React.FC<FilterRowProps> = ({ boxProps, children }) => {
	return (
		<div
			{...boxProps}
			className={cn('flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center', boxProps?.className)}
		>
			{children}
		</div>
	);
};

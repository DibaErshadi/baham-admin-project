import { cn } from '@/lib/utils';

export type PublicTemplateProps = {
	boxProps?: React.ComponentProps<'div'>;
	children?: React.ReactNode;
};

export const PublicTemplate: React.FC<PublicTemplateProps> = ({ boxProps, children }) => {
	return (
		<div {...boxProps} className={cn('min-h-dvh w-full bg-surface-secondary text-text-primary', boxProps?.className)}>
			{children}
		</div>
	);
};

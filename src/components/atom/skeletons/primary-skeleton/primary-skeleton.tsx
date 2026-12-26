import { cn } from '@/lib/utils';

export type PrimarySkeletonProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'div'>;
	elProps?: React.ComponentProps<'div'>;

	bgColor?: string;
	holderColorHex?: string;
	roundedClass?: string;
	shadowClass?: string;
};

export const PrimarySkeleton: React.FC<PrimarySkeletonProps> = ({
	children,
	boxProps,
	elProps,

	// A placeholder should read as an absence, not as content: a faint token tint, no elevation.
	bgColor = 'bg-divider/20',
	holderColorHex = 'color-mix(in oklab, var(--color-divider) 20%, transparent)',

	roundedClass = 'rounded-md',
	shadowClass = '',
}) => {
	const gradient = `linear-gradient(90deg, transparent 0%, transparent 30%, ${holderColorHex} 40%, ${holderColorHex} 60%, transparent 70%, transparent 100%)`;

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div
				{...elProps}
				className={cn(elProps?.className, bgColor, roundedClass, shadowClass, 'h-full w-full grow overflow-hidden')}
			>
				<div className='animate-holder w-full h-full blur-[1px]' style={{ background: gradient }}>
					{children}
				</div>
			</div>
		</div>
	);
};

import { cn } from '@/lib/utils';

export type PrimaryProgressVariant = 'linear' | 'circular';
export type PrimaryProgressTone = 'primary' | 'success' | 'warning' | 'danger' | 'info';

export type PrimaryProgressProps = {
	boxProps?: React.ComponentProps<'div'>;
	value?: number | null;
	max?: number;
	variant?: PrimaryProgressVariant;
	tone?: PrimaryProgressTone;
	label?: React.ReactNode;
	showValue?: boolean;
	size?: number;
};

const toneMap: Record<PrimaryProgressTone, { fill: string; text: string }> = {
	primary: { fill: 'bg-primary', text: 'text-primary' },
	success: { fill: 'bg-success-fill', text: 'text-success' },
	warning: { fill: 'bg-warning-fill', text: 'text-warning' },
	danger: { fill: 'bg-danger-fill', text: 'text-danger' },
	info: { fill: 'bg-info-fill', text: 'text-info' },
};

export const PrimaryProgress: React.FC<PrimaryProgressProps> = ({
	boxProps,
	value,
	max = 100,
	variant = 'linear',
	tone = 'primary',
	label,
	showValue = false,
	size = 44,
}) => {
	const isIndeterminate = value == null;
	const safeMax = max > 0 ? max : 100;
	const percentage = isIndeterminate ? 25 : Math.min(100, Math.max(0, (value / safeMax) * 100));
	const { fill: fillClass, text: textClass } = toneMap[tone];
	const accessibilityProps = {
		'aria-valuemax': safeMax,
		'aria-valuemin': 0,
		'aria-valuenow': isIndeterminate ? undefined : Math.min(safeMax, Math.max(0, value)),
		role: 'progressbar' as const,
	};

	if (variant === 'circular') {
		const strokeWidth = Math.max(3, Math.round(size / 10));
		const radius = (size - strokeWidth) / 2;
		const circumference = 2 * Math.PI * radius;

		return (
			<div
				{...boxProps}
				{...accessibilityProps}
				aria-label={typeof label === 'string' ? label : undefined}
				className={cn('inline-flex flex-col items-center gap-2', textClass, boxProps?.className)}
			>
				<div
					className={cn('relative', isIndeterminate && 'motion-safe:animate-spin')}
					style={{ height: size, width: size }}
				>
					<svg aria-hidden='true' className='-rotate-90' height={size} viewBox={`0 0 ${size} ${size}`} width={size}>
						<circle
							className='stroke-divider/30'
							cx={size / 2}
							cy={size / 2}
							fill='none'
							r={radius}
							strokeWidth={strokeWidth}
						/>
						<circle
							className='stroke-current transition-[stroke-dashoffset] duration-300 ease-premium'
							cx={size / 2}
							cy={size / 2}
							fill='none'
							r={radius}
							strokeDasharray={circumference}
							strokeDashoffset={circumference * (1 - percentage / 100)}
							strokeLinecap='round'
							strokeWidth={strokeWidth}
						/>
					</svg>
					{showValue && !isIndeterminate && (
						<span className='absolute inset-0 flex items-center justify-center text-[10px] font-bold'>
							{Math.round(percentage)}٪
						</span>
					)}
				</div>
				{label && <span className='text-xs text-text-secondary'>{label}</span>}
			</div>
		);
	}

	return (
		<div
			{...boxProps}
			{...accessibilityProps}
			aria-label={typeof label === 'string' ? label : undefined}
			className={cn('w-full', boxProps?.className)}
		>
			{(label || showValue) && (
				<div className='mb-2 flex items-center justify-between gap-3 text-xs'>
					<span className='text-text-secondary'>{label}</span>
					{showValue && !isIndeterminate && (
						<span className={cn('font-semibold', textClass)}>{Math.round(percentage)}٪</span>
					)}
				</div>
			)}
			<div className='h-2 overflow-hidden rounded-full bg-divider/25'>
				<span
					aria-hidden='true'
					className={cn(
						'block h-full rounded-full transition-transform duration-300 ease-premium',
						fillClass,
						isIndeterminate && 'motion-safe:animate-pulse',
					)}
					style={{ transform: `translateX(${100 - percentage}%)` }}
				/>
			</div>
		</div>
	);
};

import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type StatusBadgeTone = 'success' | 'danger' | 'warning' | 'info' | 'primary' | 'neutral';
export type StatusBadgeVariant = 'soft' | 'solid' | 'outline';
export type StatusBadgeSize = 'sm' | 'md' | 'lg';

export type StatusBadgeProps = {
	boxProps?: React.ComponentProps<'span'>;
	//
	label?: React.ReactNode;
	tone?: StatusBadgeTone;
	active?: boolean;
	variant?: StatusBadgeVariant;
	size?: StatusBadgeSize;
	dot?: boolean;
	pulse?: boolean;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const StatusBadge: React.FC<StatusBadgeProps> = ({
	boxProps,
	//
	label,
	tone,
	active,
	variant = 'soft',
	size = 'md',
	dot = false,
	pulse,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const resolvedTone: StatusBadgeTone = tone ?? (active === true ? 'success' : active === false ? 'danger' : 'neutral');
	const resolvedPulse = pulse ?? (resolvedTone === 'success' && active !== false);

	const sizeMap: Record<StatusBadgeSize, string> = {
		sm: 'gap-1 px-2 py-0.5 text-2xs rounded-md min-w-8 min-h-4',
		md: 'gap-1.5 px-2.5 py-0.5 text-xs rounded-lg min-w-10 min-h-6',
		lg: 'gap-2 px-3 py-1 text-xs rounded-xl min-w-20 min-h-8',
	};

	const dotSizeMap: Record<StatusBadgeSize, string> = {
		sm: 'size-1.5',
		md: 'size-1.5',
		lg: 'size-2',
	};

	const softMap: Record<StatusBadgeTone, string> = {
		success: 'bg-success/5 text-success ring-success/20',
		danger: 'bg-danger/5 text-danger ring-danger/20',
		warning: 'bg-warning/5 text-warning ring-warning/20',
		info: 'bg-info/5 text-info ring-info/20',
		primary: 'bg-primary/5 text-primary ring-primary/20',
		neutral: 'bg-divider/5 text-text-secondary ring-divider/30',
	};

	const solidMap: Record<StatusBadgeTone, string> = {
		success: 'bg-success-fill text-on-success ring-success/30',
		danger: 'bg-danger-fill text-on-danger ring-danger/30',
		warning: 'bg-warning-fill text-on-warning ring-warning/30',
		info: 'bg-info-fill text-on-info ring-info/30',
		primary: 'bg-primary text-on-primary ring-primary/30',
		neutral: 'bg-divider text-on-neutral ring-divider/40',
	};

	const outlineMap: Record<StatusBadgeTone, string> = {
		success: 'text-success ring-success/40',
		danger: 'text-danger ring-danger/40',
		warning: 'text-warning ring-warning/40',
		info: 'text-info ring-info/40',
		primary: 'text-primary ring-primary/40',
		neutral: 'text-text-secondary ring-divider/50',
	};

	const dotColorMap: Record<StatusBadgeTone, string> = {
		success: 'bg-success-fill',
		danger: 'bg-danger-fill',
		warning: 'bg-warning-fill',
		info: 'bg-info-fill',
		primary: 'bg-primary',
		neutral: 'bg-text-tertiary',
	};

	const variantMap: Record<StatusBadgeVariant, Record<StatusBadgeTone, string>> = {
		soft: softMap,
		solid: solidMap,
		outline: outlineMap,
	};

	// On a solid badge the dot is the ink, whatever `text-on-<tone>` resolved to for this tone.
	const dotColor = variant === 'solid' ? 'bg-current' : dotColorMap[resolvedTone];

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<span
			{...boxProps}
			className={cn(
				'inline-flex items-center justify-center whitespace-nowrap align-middle font-medium ring-1 ring-inset',
				sizeMap[size],
				variantMap[variant][resolvedTone],
				boxProps?.className,
			)}
		>
			{dot && (
				<span className={cn('relative flex shrink-0 items-center justify-center', dotSizeMap[size])}>
					{resolvedPulse && (
						<span className={cn('absolute inline-flex size-full animate-ping rounded-full opacity-60', dotColor)} />
					)}
					<span className={cn('relative inline-flex size-full rounded-full', dotColor)} />
				</span>
			)}
			{label}
		</span>
	);
};

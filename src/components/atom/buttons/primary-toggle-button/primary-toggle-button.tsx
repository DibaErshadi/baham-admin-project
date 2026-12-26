'use client';

import { motion } from 'framer-motion';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type ToggleButtonSize = 'sm' | 'md' | 'lg';
export type ToggleButtonColor = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info';

export type PrimaryToggleButtonProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	size?: ToggleButtonSize;
	color?: ToggleButtonColor;
	//
	label?: string | null;
	labelClass?: string;
	//
	value?: boolean | 'N' | 'Y' | '';
	onChange?: ((value: boolean | 'Y' | 'N') => void) | null;
	readOnly?: boolean;
	disabled?: boolean;
};

// ─── Style Maps ───────────────────────────────────────────────────────────────

// Track heights step with the control ramp; the knob is inset 2px on every side.
const sizeMap: Record<ToggleButtonSize, { track: string; knob: string }> = {
	sm: { track: 'w-9 h-5 p-0.5', knob: 'size-4' },
	md: { track: 'w-11 h-6 p-0.5', knob: 'size-5' },
	lg: { track: 'w-14 h-7 p-0.5', knob: 'size-6' },
};

const onColorMap: Record<ToggleButtonColor, string> = {
	primary: 'bg-primary',
	secondary: 'bg-secondary',
	success: 'bg-success-fill',
	danger: 'bg-danger-fill',
	warning: 'bg-warning-fill',
	info: 'bg-info-fill',
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryToggleButton: React.FC<PrimaryToggleButtonProps> = ({
	boxProps,
	//
	size = 'md',
	color = 'primary',
	//
	label = '',
	labelClass = '',
	//
	value = '',
	onChange = null,
	readOnly = false,
	disabled = false,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const isActive = !(!value || value === 'N');
	const isInteractive = Boolean(onChange) && !readOnly && !disabled;

	const dims = sizeMap[size];

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const changeHandle = () => {
		if (!isInteractive) return;
		// The value is dual-typed: a `'Y'`/`'N'` flag round-trips as itself, anything else as a boolean.
		const formattedValue = (value === 'N' && 'Y') || (value === 'Y' && 'N') || (!value && true) || false;
		onChange?.(formattedValue);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div className='flex items-center gap-2'>
				<button
					type='button'
					role='switch'
					aria-checked={isActive}
					aria-readonly={readOnly || undefined}
					disabled={disabled}
					onClick={changeHandle}
					className={cn(
						'relative flex shrink-0 select-none items-center rounded-full',
						dims.track,
						isActive ? onColorMap[color] : 'bg-divider/50',
						isActive ? 'justify-end' : 'justify-start',
						'transition-colors duration-200 ease-premium',
						isInteractive ? 'cursor-pointer' : 'cursor-default',
						disabled && 'opacity-55 cursor-not-allowed',
						'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-primary',
					)}
				>
					<motion.span
						layout
						transition={motionPresets.SPRING}
						className={cn('rounded-full bg-surface-primary shadow-sm will-change-transform', dims.knob)}
					/>
				</button>

				{label && (
					<span
						className={cn(isInteractive && 'cursor-pointer', disabled && 'opacity-55', labelClass)}
						onClick={changeHandle}
					>
						{label}
					</span>
				)}
			</div>
		</div>
	);
};

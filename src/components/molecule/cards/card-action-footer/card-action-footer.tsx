'use client';

import { Fragment } from 'react';

import { motion } from 'framer-motion';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type CardAction = {
	icon: React.ReactNode;
	label: string;
	onClick: () => void;
	variant?: 'default' | 'info' | 'warning' | 'danger';
	// Mirrors `ActionListItem.access` — `false` drops the entry. Pass `useFeatureAccess(...)` booleans.
	access?: boolean;
};

export type CardActionFooterProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	actions: CardAction[];
};

// ─── Component ──────────────────────────────────────────────────────────────

export const CardActionFooter: React.FC<CardActionFooterProps> = ({
	boxProps,
	//
	actions,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const variantMap: Record<NonNullable<CardAction['variant']>, string> = {
		default: 'hover:bg-secondary/50 hover:text-text-primary',
		info: 'hover:bg-info/10 hover:text-info',
		warning: 'hover:bg-warning/10 hover:text-warning',
		danger: 'hover:bg-danger/10 hover:text-danger',
	};

	const visibleActions = actions.filter((action) => action.access !== false);

	// ─── Render ───────────────────────────────────────────────────────────────

	// Nothing left to show means no footer at all — an empty divider row reads as a broken card.
	if (!visibleActions.length) return null;

	return (
		<div
			{...boxProps}
			className={cn(
				'flex items-center justify-end gap-1 border-t border-divider/30 pt-2 font-medium',
				boxProps?.className,
			)}
		>
			{visibleActions.map((action, index) => (
				<Fragment key={action.label}>
					{index > 0 && <span className='h-3 w-px bg-divider/30' />}
					<motion.button
						type='button'
						onClick={action.onClick}
						whileHover={motionPresets.hoverGrow}
						whileTap={motionPresets.tap}
						transition={motionPresets.SPRING_STIFF}
						className={cn(
							'grow flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs text-text-tertiary transition-colors duration-150',
							'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
							variantMap[action.variant ?? 'default'],
						)}
					>
						{action.icon} {action.label}
					</motion.button>
				</Fragment>
			))}
		</div>
	);
};

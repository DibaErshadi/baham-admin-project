'use client';

import { motion } from 'framer-motion';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

export type PageTab<T extends string = string> = {
	key: T;
	name: string;
	disabled?: boolean;
};

export type PageTabsProps<T extends string = string> = {
	boxProps?: React.ComponentProps<'div'>;
	//
	tabs: PageTab<T>[];
	value: T;
	onChange: (key: T) => void;
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Underline tab strip for in-page sections (not navigation — the caller owns where the state lives).
 *
 * The active underline is a `layoutId` element, so two strips mounted at once would fight over it;
 * the id is derived from the tab keys rather than a constant to keep independent strips apart.
 */
export const PageTabs = <T extends string = string>({
	boxProps,
	//
	tabs,
	value,
	onChange,
}: PageTabsProps<T>) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const layoutId = `page-tabs-${tabs.map((tab) => tab.key).join('-')}`;

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const changeHandler = (tab: PageTab<T>) => {
		if (tab.disabled || tab.key === value) return;
		onChange(tab.key);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div
			{...boxProps}
			role='tablist'
			// `overflow-y-hidden` is not redundant: setting `overflow-x` to anything but `visible` makes the
			// computed `overflow-y` `auto`, so the active underline used to raise a vertical scrollbar — on
			// an RTL page that painted as a stray bar down the left edge of the strip.
			className={cn(
				'flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b border-divider/25',
				boxProps?.className,
			)}
		>
			{tabs.map((tab) => {
				const isActive = tab.key === value;

				return (
					<button
						key={tab.key}
						type='button'
						role='tab'
						aria-selected={isActive}
						disabled={tab.disabled}
						onClick={() => changeHandler(tab)}
						className={cn(
							'relative shrink-0 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors duration-200 ease-premium',
							'disabled:cursor-not-allowed disabled:opacity-40',
							isActive ? 'text-primary' : 'text-text-tertiary hover:text-text-secondary',
						)}
					>
						{tab.name}
						{isActive && (
							<motion.span
								layoutId={layoutId}
								transition={motionPresets.SPRING_SOFT}
								className='absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary'
							/>
						)}
					</button>
				);
			})}
		</div>
	);
};

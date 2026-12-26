'use client';

import React, { useId } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp } from 'lucide-react';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PrimaryAccordionProps = {
	children?: React.ReactNode;
	// ui
	boxProps?: React.ComponentProps<'div'>;
	iconProps?: React.ComponentProps<'span'>;
	rounded?: string;
	border?: string;
	expandBorderColor?: string;
	collapseBorderColor?: string;
	disabledBorderColor?: string;
	// logic
	collapse?: boolean;
	disabled?: boolean;
	onChange?: ((collapse: boolean) => void) | null;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryAccordion: React.FC<PrimaryAccordionProps> = ({
	children,
	//ui
	boxProps,
	iconProps,
	rounded = 'rounded-lg',
	border = 'border-2',
	expandBorderColor = 'border-divider/50',
	collapseBorderColor = 'border-divider/30',
	disabledBorderColor = 'border-divider/20',
	//logic
	collapse = true,
	disabled = false,
	onChange = () => {},
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	// The component takes exactly two slots — [header, body] — so the children are read positionally.
	const [header = null, body = null] = React.Children.toArray(children);

	const baseId = useId();
	const headerId = `${baseId}-header`;
	const panelId = `${baseId}-panel`;

	const borderClass = cn(
		border,
		(disabled && disabledBorderColor) || (collapse && collapseBorderColor) || (!collapse && expandBorderColor) || '',
	);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const toggleHandler = () => {
		if (!onChange || disabled) return;
		onChange(!collapse);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn('relative', borderClass, rounded, boxProps?.className)}>
			{/* Only the header toggles. With the handler on the root, a click anywhere in an open body
			    collapsed it — and the panel could not be reached by keyboard at all. */}
			<button
				type='button'
				id={headerId}
				aria-expanded={!collapse}
				aria-controls={panelId}
				disabled={disabled}
				onClick={toggleHandler}
				className={cn(
					'relative w-full text-start',
					rounded,
					disabled ? 'cursor-default' : 'cursor-pointer',
					'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/45',
				)}
			>
				{!disabled && (
					<ChevronUp
						aria-hidden='true'
						className={cn(
							// Centred on the header, not the whole component — an open body used to drag the
							// chevron down with it.
							'absolute left-2 top-[calc(50%-10px)] transition-transform duration-300 ease-premium',
							collapse && 'rotate-180',
							iconProps?.className,
						)}
						size={20}
						strokeWidth='2px'
					/>
				)}
				{header}
			</button>

			<AnimatePresence initial={false}>
				{!collapse && (
					<motion.div
						id={panelId}
						role='region'
						aria-labelledby={headerId}
						variants={motionPresets.expandHeight()}
						initial='hidden'
						animate='visible'
						exit='exit'
						className='overflow-hidden'
					>
						{body}
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

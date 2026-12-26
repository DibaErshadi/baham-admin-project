'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { EllipsisVertical } from 'lucide-react';
import { createPortal } from 'react-dom';

import type { ActionIconButtonProps, ActionTone } from '@/components/atom';
import { ActionIconButton } from '@/components/atom';
import { useAnchoredPosition } from '@/hooks/use-anchored-position/use-anchored-position';
import { useDisclosure } from '@/hooks/use-disclosure/use-disclosure';
import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type ActionsListVariant = 'inline' | 'dropdown';

export type ActionListItem = ActionIconButtonProps & {
	label?: React.ReactNode;
	visible?: boolean;
	access?: boolean;
};

export type ActionsListProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	list?: ActionListItem[];
	variant?: ActionsListVariant;
	dropdownLabel?: string;
};

// ─── Constants ──────────────────────────────────────────────────────────────

const MENU_GAP = 6;
const MENU_WIDTH = 176;

const toneClassMap: Record<ActionTone, string> = {
	primary: 'text-primary',
	success: 'text-success',
	danger: 'text-danger',
	warning: 'text-warning',
	info: 'text-info',
	neutral: 'text-text-secondary',
	default: 'text-text-secondary',
};

// ─── Component ──────────────────────────────────────────────────────────────

export const ActionsList: React.FC<ActionsListProps> = ({
	boxProps,
	//
	list = [],
	variant = 'inline',
	dropdownLabel = 'نمایش عملیات',
}) => {
	// ─── State ────────────────────────────────────────────────────────────────

	const { isOpen, close, toggle } = useDisclosure();

	// ─── Refs ─────────────────────────────────────────────────────────────────

	// The menu is portaled to `body`, so it is not a DOM descendant of the trigger — the hook counts
	// both as inside, and returns focus to the trigger when the menu closes.
	const {
		surfaceRef: menuRef,
		triggerRef,
		portalTarget,
		surfaceProps,
	} = useOverlay<HTMLDivElement, HTMLButtonElement>({
		open: isOpen,
		onClose: close,
		autoFocus: true,
		trapFocus: true,
	});

	const { style: menuStyle } = useAnchoredPosition<HTMLDivElement, HTMLButtonElement>({
		open: isOpen,
		surfaceRef: menuRef,
		triggerRef,
		placement: 'bottom-right',
		width: MENU_WIDTH,
		gap: MENU_GAP,
		viewportPadding: MENU_GAP,
	});

	// ─── Computed ─────────────────────────────────────────────────────────────

	const visibleItems = list.filter((item) => item.visible !== false && item.access !== false);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const toggleHandler = (event: React.MouseEvent<HTMLButtonElement>) => {
		event.stopPropagation();
		toggle();
	};

	const actionHandler = (event: React.MouseEvent<HTMLButtonElement>, item: ActionListItem) => {
		event.stopPropagation();
		if (item.disabled) return;
		close();
		item.onClick?.();
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	if (variant === 'dropdown') {
		return (
			<div {...boxProps} className={cn('flex items-center justify-end', boxProps?.className)}>
				<motion.button
					ref={triggerRef}
					type='button'
					onClick={toggleHandler}
					aria-label={dropdownLabel}
					aria-haspopup='menu'
					aria-expanded={isOpen}
					whileTap={motionPresets.tap}
					animate={{ rotate: isOpen ? 90 : 0 }}
					transition={motionPresets.SPRING_STIFF}
					className={cn(
						'flex size-10 cursor-pointer items-center justify-center rounded-lg text-primary transition-colors',
						'hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
						isOpen && 'bg-primary/10',
					)}
				>
					<EllipsisVertical size={20} strokeWidth={2} />
				</motion.button>

				{portalTarget &&
					createPortal(
						<AnimatePresence>
							{isOpen && (
								<motion.div
									{...surfaceProps}
									ref={menuRef}
									role='menu'
									tabIndex={-1}
									variants={motionPresets.staggerSurface()}
									initial='hidden'
									animate='visible'
									exit='exit'
									style={menuStyle}
									className='z-400 overflow-hidden rounded-lg border border-divider/40 bg-surface-primary p-1.5 shadow-lg outline-none'
								>
									{visibleItems.map((item, index) => {
										const Icon = item.icon;
										const content = item.label ?? item.tooltip;

										return (
											<motion.button
												key={index}
												type='button'
												role='menuitem'
												disabled={item.disabled}
												onClick={(event) => actionHandler(event, item)}
												variants={motionPresets.staggerItem(motionPresets.DISTANCE.sm / 2, motionPresets.DURATION.fast)}
												className={cn(
													'flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 text-start text-sm transition-colors',
													'hover:bg-surface-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
													item.tone ? toneClassMap[item.tone] : toneClassMap.default,
													item.disabled && 'cursor-not-allowed opacity-40',
												)}
											>
												{Icon && <Icon size={17} strokeWidth={1.75} className='shrink-0' />}
												<span className='truncate'>{content}</span>
											</motion.button>
										);
									})}
								</motion.div>
							)}
						</AnimatePresence>,
						portalTarget,
					)}
			</div>
		);
	}

	return (
		<div {...boxProps} className={cn('flex flex-wrap items-center justify-end gap-1', boxProps?.className)}>
			{visibleItems.map((item, index) => (
				<ActionIconButton key={index} {...item} />
			))}
		</div>
	);
};

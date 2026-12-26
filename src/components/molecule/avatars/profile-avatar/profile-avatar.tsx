'use client';

import Link from 'next/link';

import { AnimatePresence, motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ChevronDown, ChevronLeft } from 'lucide-react';
import { createPortal } from 'react-dom';

import { PrimaryAvatar } from '@/components/atom';
import type { AnchoredPlacement } from '@/hooks/use-anchored-position/use-anchored-position';
import { useAnchoredPosition } from '@/hooks/use-anchored-position/use-anchored-position';
import { useDisclosure } from '@/hooks/use-disclosure/use-disclosure';
import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

/** Owned by `useAnchoredPosition`; re-exported here so `ProfileAvatarProps` stays source-compatible. */
export type DropdownPlacement = AnchoredPlacement;

export type ProfileAvatarProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	username?: string | null;
	avatarSrc?: string | null;
	usernameClassName?: string;
	cellphone?: string | number | null;
	cellphoneClassName?: string;
	hideCellphone?: boolean;
	dropdownMenu?: boolean;
	collapse?: boolean;
	placement?: DropdownPlacement;
	menuWidth?: number | string;
	/** Dropdown entries; an empty list renders the account header only. */
	routes?: ProfileRoute[];
};

/**
 * One dropdown entry. Every entry is a real route, so each renders as an anchor and keeps
 * middle-click / open-in-new-tab. The owning template supplies the list — this molecule stays
 * route-agnostic.
 */
export type ProfileRoute = {
	name: string;
	description?: string;
	Icon: LucideIcon;
	href: string;
};

const MENU_MIN_WIDTH = 248;

export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
	boxProps,
	//
	username,
	avatarSrc,
	usernameClassName,
	cellphone,
	cellphoneClassName,
	hideCellphone = false,
	dropdownMenu = false,
	collapse = false,
	placement,
	menuWidth,
	routes = [],
}) => {
	const { isOpen, close, toggle } = useDisclosure();
	// Portaled menu: the wrapper is the trigger, so the hook treats a press on either as inside.
	const {
		surfaceRef: menuRef,
		triggerRef: wrapperRef,
		portalTarget,
	} = useOverlay<HTMLDivElement, HTMLDivElement>({ open: isOpen, onClose: close, autoFocus: true });

	const resolvedPlacement: DropdownPlacement = placement ?? (collapse ? 'left-bottom' : 'top-right');

	// `flip: false` keeps the pre-hook behaviour exactly. `menuWidth` may be a CSS length, so the width
	// stays in the surface's own style and the hook measures whatever that produces.
	const { style: menuStyle } = useAnchoredPosition<HTMLDivElement, HTMLDivElement>({
		open: isOpen,
		surfaceRef: menuRef,
		triggerRef: wrapperRef,
		placement: resolvedPlacement,
		flip: false,
	});

	const toggleMenu = (e: React.MouseEvent) => {
		e.stopPropagation();
		toggle();
	};

	const itemClickHandler = (e: React.MouseEvent) => {
		e.stopPropagation();
		close();
	};

	return (
		<>
			<div
				{...boxProps}
				ref={wrapperRef}
				className={cn(
					'relative flex min-w-0 items-center gap-3',
					collapse && 'justify-center gap-0',
					dropdownMenu && 'cursor-pointer',
					boxProps?.className,
				)}
				onClick={dropdownMenu ? toggleMenu : boxProps?.onClick}
				aria-haspopup={dropdownMenu ? 'menu' : undefined}
				aria-expanded={dropdownMenu ? isOpen : undefined}
			>
				<PrimaryAvatar name={username} size='sm' src={avatarSrc} />

				{!collapse && (
					<>
						<span className='min-w-0'>
							<span className={cn('block truncate text-sm text-text-primary', usernameClassName)}>
								{username || '-'}
							</span>
							{!hideCellphone && (
								<span className={cn('mt-0.5 block truncate text-xs text-text-tertiary', cellphoneClassName)} dir='ltr'>
									{cellphone || '-'}
								</span>
							)}
						</span>

						{dropdownMenu && (
							<ChevronDown
								size={16}
								className={cn(
									'ms-auto rounded-full bg-surface-tertiary p-px opacity-75 transition-transform duration-200 ease-premium',
									isOpen && 'rotate-180',
								)}
							/>
						)}
					</>
				)}
			</div>

			{portalTarget &&
				createPortal(
					<AnimatePresence>
						{isOpen && (
							<motion.div
								ref={menuRef}
								role='menu'
								initial={{ opacity: 0, y: 6, scale: 0.98 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: 6, scale: 0.98 }}
								transition={{ duration: motionPresets.DURATION.fast, ease: motionPresets.EASE }}
								style={{ ...menuStyle, width: menuWidth, minWidth: MENU_MIN_WIDTH }}
								className='z-400 w-fit overflow-hidden rounded-xl border border-divider/35 bg-surface-primary shadow-xl'
							>
								{/* The trigger collapses to an icon in a narrow sidebar, so the menu restates the
								    account it belongs to instead of relying on the row beside it. */}
								<div className='flex items-center gap-2.5 border-b border-divider/25 bg-surface-secondary/60 px-3 py-3'>
									<PrimaryAvatar name={username} size='sm' src={avatarSrc} />
									<span className='min-w-0 flex-1'>
										<span className='block truncate text-sm font-semibold text-text-primary'>{username || '-'}</span>
										<span className='mt-0.5 block truncate text-xs text-text-tertiary' dir='ltr'>
											{cellphone || '-'}
										</span>
									</span>
								</div>

								<div className='flex flex-col gap-0.5 p-1.5'>
									{routes.map(({ name, description, href, Icon }) => {
										const itemClass =
											'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-start transition-colors duration-200 hover:bg-primary/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

										const itemContent = (
											<>
												<span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-tertiary/70 text-text-secondary transition-colors duration-200 group-hover:bg-primary/10 group-hover:text-primary'>
													<Icon size={16} strokeWidth={1.7} />
												</span>
												<span className='min-w-0 flex-1'>
													<span className='block truncate text-sm text-text-primary'>{name}</span>
													{description && (
														<span className='mt-0.5 block truncate text-[11px] leading-tight text-text-tertiary'>
															{description}
														</span>
													)}
												</span>
												<ChevronLeft
													aria-hidden='true'
													size={15}
													className='shrink-0 text-text-tertiary/60 transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:text-primary'
												/>
											</>
										);

										return (
											<Link key={name} role='menuitem' href={href} onClick={itemClickHandler} className={itemClass}>
												{itemContent}
											</Link>
										);
									})}
								</div>
							</motion.div>
						)}
					</AnimatePresence>,
					portalTarget,
				)}
		</>
	);
};

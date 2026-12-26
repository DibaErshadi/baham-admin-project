'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';

import { ChevronUp, X } from 'lucide-react';
import { createPortal } from 'react-dom';

import { LinkPending, PrimaryTooltip } from '@/components/atom';
import { useAccess } from '@/hooks';
import { useAnchoredPosition } from '@/hooks/use-anchored-position/use-anchored-position';
import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { cn } from '@/lib/utils';
import * as template_dashboard from '@/zustand/template/dashboard';

import { filterRoutesByAccess, type Route, routes } from '../../routes';

// ─── Types ────────────────────────────────────────────────────────────────────

type RouteState = {
	hasSubRoutes: boolean;
	isOpenSubRoutes: boolean;
	isHighlighted: boolean;
};

export type RouteMenuProps = {
	collapsed?: boolean;
	boxProps?: React.ComponentProps<'div'>;
};

// ─── Component ────────────────────────────────────────────────────────────────

export const RouteMenu: React.FC<RouteMenuProps> = ({ collapsed = false, boxProps }) => {
	const subMenuActiveRoutes = template_dashboard.useStore((s) => s.subMenuActiveRoutes);
	const pathname = usePathname();
	const { can } = useAccess();

	const [flyoutRoute, setFlyoutRoute] = useState<Route | null>(null);

	const flyoutCloseHandler = useCallback(() => setFlyoutRoute(null), []);

	// The anchor is whichever collapsed row is open, so `triggerRef` is assigned on toggle rather than
	// bound to one element — the hook then treats a press on that row as inside, and `update()` below
	// re-measures when the open row changes while the surface stays mounted.
	const {
		surfaceRef: flyoutRef,
		triggerRef: flyoutAnchorRef,
		portalTarget,
		surfaceProps: flyoutSurfaceProps,
	} = useOverlay<HTMLDivElement, HTMLElement>({
		open: !!flyoutRoute,
		onClose: flyoutCloseHandler,
		trapFocus: true,
	});

	const { style: flyoutStyle, update: flyoutUpdate } = useAnchoredPosition<HTMLDivElement, HTMLElement>({
		open: !!flyoutRoute,
		surfaceRef: flyoutRef,
		triggerRef: flyoutAnchorRef,
		placement: 'left-top',
		gap: 8,
		minWidth: FLYOUT_MIN_WIDTH,
	});

	const visibleRoutes = useMemo(() => filterRoutesByAccess(routes, can), [can]);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const subMenuToggleHandler = useCallback(
		(routeName: string) => {
			template_dashboard.changeScope.subMenuActiveRoutes({ [routeName]: !subMenuActiveRoutes[routeName] });
		},
		[subMenuActiveRoutes],
	);

	const flyoutToggleHandler = useCallback(
		(route: Route, trigger: HTMLElement) => {
			// The whole row is the anchor, not the button inside it, so the panel lines up with the rail.
			flyoutAnchorRef.current = trigger.closest('li') ?? trigger;
			setFlyoutRoute((current) => (current?.name === route.name ? null : route));
		},
		[flyoutAnchorRef],
	);

	const rowClickHandler = useCallback(
		(route: Route, event: React.MouseEvent<HTMLElement>) => {
			if (collapsed) flyoutToggleHandler(route, event.currentTarget);
			else subMenuToggleHandler(route.name);
		},
		[collapsed, flyoutToggleHandler, subMenuToggleHandler],
	);

	// ─── Effects ──────────────────────────────────────────────────────────────

	useEffect(() => {
		if (flyoutRoute) flyoutUpdate();
	}, [flyoutRoute, flyoutUpdate]);

	useEffect(() => {
		flyoutCloseHandler();
	}, [pathname, collapsed, flyoutCloseHandler]);

	// ─── Computed ─────────────────────────────────────────────────────────────

	const getRouteState = (route: Route): RouteState => {
		const hasSubRoutes = (route.subRoutes ?? []).length > 0;
		const isActiveRoute = route.activePath?.test(pathname) ?? false;
		const isOpenSubRoutes = hasSubRoutes && !!subMenuActiveRoutes[route.name];
		const isActiveSubRoute =
			hasSubRoutes && (route.subRoutes ?? []).some((item) => item.activePath?.test(pathname) ?? false);
		const isHighlighted = hasSubRoutes ? !isOpenSubRoutes && (isActiveRoute || isActiveSubRoute) : isActiveRoute;

		return { hasSubRoutes, isOpenSubRoutes, isHighlighted };
	};

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const renderIcon = (route: Route, highlighted: boolean) => {
		const Icon = route.icon;
		if (!Icon) return null;

		return (
			<Icon
				aria-hidden='true'
				size={20}
				strokeWidth='1.5'
				className={cn(
					'shrink-0 transition-[color,transform] duration-200 ease-premium group-hover:scale-110',
					highlighted && 'scale-105 text-primary',
				)}
			/>
		);
	};

	const renderFlyoutItem = (route: Route, depth = 0): React.ReactNode => {
		const { hasSubRoutes, isOpenSubRoutes, isHighlighted } = getRouteState(route);
		const itemClass = cn(flyoutItemBaseClass, isHighlighted ? liActiveClass : liDeactiveClass);
		const itemContent = (
			<>
				{renderIcon(route, isHighlighted)}
				<span className='min-w-0 flex-1 truncate text-start'>{route.name}</span>
			</>
		);
		const chevron = (
			<ChevronUp aria-hidden='true' size={15} className={cn('shrink-0', !isOpenSubRoutes && 'rotate-180')} />
		);

		return (
			<li key={`${route.name}-${depth}`} className='relative'>
				{/* A branch that also owns a path keeps both affordances: the row navigates, the chevron
				    expands. Collapsing them into one control makes the other destination unreachable. */}
				<div className='flex items-stretch'>
					{route.path ? (
						<Link href={route.path} aria-current={isHighlighted ? 'page' : undefined} className={itemClass}>
							{itemContent}
							{!hasSubRoutes && <LinkPending spinner={false} />}
						</Link>
					) : (
						<button
							type='button'
							className={itemClass}
							aria-expanded={hasSubRoutes ? isOpenSubRoutes : undefined}
							onClick={() => subMenuToggleHandler(route.name)}
						>
							{itemContent}
							{hasSubRoutes && chevron}
						</button>
					)}

					{route.path && hasSubRoutes && (
						<button
							type='button'
							aria-label={`${isOpenSubRoutes ? 'بستن' : 'باز کردن'} زیرمنوی ${route.name}`}
							aria-expanded={isOpenSubRoutes}
							className={subMenuToggleClass}
							onClick={() => subMenuToggleHandler(route.name)}
						>
							{chevron}
						</button>
					)}
				</div>

				{hasSubRoutes && isOpenSubRoutes && (
					<ul className='ms-4 mt-1 space-y-1 border-s border-divider/20 ps-2'>
						{(route.subRoutes ?? []).map((item) => renderFlyoutItem(item, depth + 1))}
					</ul>
				)}
			</li>
		);
	};

	const renderRow = (route: Route, depth = 0) => {
		const { hasSubRoutes, isOpenSubRoutes, isHighlighted } = getRouteState(route);
		// On the collapsed rail a branch always opens the flyout, even when it owns a path: the rail has
		// no room for a second control, and the flyout header carries that path as its own link.
		const opensFlyout = collapsed && hasSubRoutes;
		const isFlyoutOpen = opensFlyout && flyoutRoute?.name === route.name;
		const highlighted = isFlyoutOpen ? false : isHighlighted;

		// The row's padding lives on the link/button, not on the `<li>`: a padded band around the
		// anchor swallows clicks that visually land on the row.
		const triggerClass = cn(
			'flex cursor-pointer items-center gap-2.5 rounded-lg py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40',
			collapsed ? 'w-full justify-center px-2' : 'min-w-0 flex-1 px-3',
		);
		const triggerContent = (
			<>
				{renderIcon(route, highlighted)}
				{!collapsed && (
					<span
						className={cn(
							'flex-1 truncate text-sm transition-transform duration-200 ease-premium group-hover:-translate-x-0.5',
							highlighted && 'font-semibold',
						)}
					>
						{route.name}
					</span>
				)}
			</>
		);

		const trigger =
			route.path && !opensFlyout ? (
				<Link
					href={route.path}
					aria-label={collapsed ? route.name : undefined}
					aria-current={highlighted ? 'page' : undefined}
					className={triggerClass}
				>
					{triggerContent}
					<LinkPending spinner={!collapsed && !hasSubRoutes} />
				</Link>
			) : (
				<button
					type='button'
					className={cn(triggerClass, 'text-start')}
					aria-label={collapsed ? route.name : undefined}
					aria-haspopup={opensFlyout ? 'dialog' : undefined}
					aria-expanded={hasSubRoutes ? (opensFlyout ? isFlyoutOpen : isOpenSubRoutes) : undefined}
					onClick={(event) => rowClickHandler(route, event)}
				>
					{triggerContent}
				</button>
			);

		return (
			<Fragment key={route.name}>
				<li className={cn(rowBaseClass, collapsed && 'justify-center', highlighted ? liActiveClass : liDeactiveClass)}>
					<span
						aria-hidden='true'
						className={cn(
							'pointer-events-none absolute inset-y-2 inset-s-0 w-1 rounded-full bg-primary transition-opacity duration-200 ease-premium',
							highlighted ? 'opacity-100' : 'opacity-0',
						)}
					/>

					{collapsed && !hasSubRoutes ? (
						<PrimaryTooltip content={route.name} side='left' boxProps={{ className: 'block w-full rounded-lg' }}>
							{trigger}
						</PrimaryTooltip>
					) : (
						trigger
					)}

					{!collapsed && hasSubRoutes && (
						<button
							type='button'
							aria-label={`${isOpenSubRoutes ? 'بستن' : 'باز کردن'} زیرمنوی ${route.name}`}
							aria-expanded={isOpenSubRoutes}
							className={subMenuToggleClass}
							onClick={() => subMenuToggleHandler(route.name)}
						>
							<ChevronUp size={16} className={cn('transition duration-200', !isOpenSubRoutes && 'rotate-180')} />
						</button>
					)}
				</li>

				{!collapsed && hasSubRoutes && isOpenSubRoutes && (
					<ul className={cn('animate-fade-up space-y-0.5', depth === 0 ? 'px-2' : 'px-1')}>
						{(route.subRoutes ?? []).map((item) => renderRow(item, depth + 1))}
					</ul>
				)}
			</Fragment>
		);
	};

	const renderGroupHeader = (label: string) =>
		collapsed ? (
			<li key={`group-${label}`} aria-hidden='true' className='my-2 h-px bg-divider/20' />
		) : (
			<li
				key={`group-${label}`}
				className='flex items-center gap-2 px-1 pb-1 pt-3 text-xs font-medium text-text-tertiary'
			>
				<span>{label}</span>
				<span className='h-px flex-1 bg-divider/20' />
			</li>
		);

	const renderFlyout = (route: Route) => (
		<div
			{...flyoutSurfaceProps}
			ref={flyoutRef}
			role='dialog'
			aria-modal='true'
			aria-label={`زیرمنوی ${route.name}`}
			tabIndex={-1}
			style={flyoutStyle}
			className='z-400 flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl border border-divider/30 bg-surface-primary shadow-xl outline-none'
		>
			<div className='flex shrink-0 items-center gap-3 border-b border-divider/20 bg-surface-secondary/70 px-4 py-3'>
				{route.path ? (
					<Link
						href={route.path}
						className='relative min-w-0 flex-1 truncate rounded-lg text-sm font-semibold text-text-primary transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'
					>
						{route.name}
						<LinkPending spinner={false} />
					</Link>
				) : (
					<span className='min-w-0 flex-1 truncate text-sm font-semibold text-text-primary'>{route.name}</span>
				)}
				<button
					type='button'
					aria-label='بستن زیرمنو'
					onClick={flyoutCloseHandler}
					className='flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-tertiary transition-colors hover:bg-surface-tertiary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'
				>
					<X aria-hidden='true' size={16} />
				</button>
			</div>
			<ul className='min-h-0 space-y-1 overflow-y-auto overscroll-contain p-2'>
				{(route.subRoutes ?? []).map((item) => renderFlyoutItem(item))}
			</ul>
		</div>
	);

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn('py-3', boxProps?.className)}>
			<ul className={cn('space-y-1', collapsed ? 'px-2' : 'px-3')}>
				{visibleRoutes.map((route, index) => {
					const showGroupHeader = !!route.group && route.group !== visibleRoutes[index - 1]?.group;

					return (
						<Fragment key={route.name}>
							{showGroupHeader && route.group && renderGroupHeader(route.group)}
							{renderRow(route)}
						</Fragment>
					);
				})}
			</ul>

			{flyoutRoute && portalTarget && createPortal(renderFlyout(flyoutRoute), portalTarget)}
		</div>
	);
};

// ─── Class Constants ──────────────────────────────────────────────────────────

const FLYOUT_MIN_WIDTH = 224;

const rowBaseClass =
	'group relative flex w-full select-none items-center overflow-hidden rounded-lg transition-colors duration-200 ease-premium active:scale-[0.98]';

const flyoutItemBaseClass =
	'group relative flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40';

const subMenuToggleClass =
	'flex shrink-0 items-center self-stretch rounded-lg px-2 text-text-tertiary transition-colors duration-150 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40';

// The active row is a filled pill plus the rail indicator — no border, because a 1px outline on a
// tinted fill reads as a second, competing edge next to the panel's own.
const liActiveClass = 'bg-primary/10 text-primary';
const liDeactiveClass = 'text-text-secondary hover:bg-surface-tertiary hover:text-text-primary';

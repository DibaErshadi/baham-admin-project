'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { motion, useReducedMotion } from 'framer-motion';

import { NotAccess } from '@/components/atom';
import { useAccess, useAuthGuard } from '@/hooks';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';
import * as template_dashboard from '@/zustand/template/dashboard';
import * as universal_account from '@/zustand/universal/account';
import * as universal_breakpoint from '@/zustand/universal/breakpoint';

import { Header, LogoutModal, SideNav } from './components';
import { findRouteBranch, routes } from './routes';

export type DashboardTemplateProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'div'>;
};

export const DashboardTemplate: React.FC<DashboardTemplateProps> = ({ children, boxProps }) => {
	const collapseSideNav = template_dashboard.useStore((s) => s.collapseSideNav);
	const showLogoutModal = template_dashboard.useStore((s) => s.showLogoutModal);
	const userLoginInfo = universal_account.useStore((s) => s.userLoginInfo);
	const isDesktop = universal_breakpoint.useStore((s) => s.isDesktop);

	const pathname = usePathname();
	const reduceMotion = useReducedMotion();
	const { can } = useAccess();

	// The store persists the sidebar preferences but defers hydration, so the first client render
	// still matches the server HTML. Applying the stored value here costs one frame of the default.
	useEffect(() => {
		void template_dashboard.hydrate();
	}, []);

	// UX fallback only. The real gate is `app/(dashboard)/layout.tsx`, which validates the sealed
	// cookie server-side; this covers a session that ends while the page is already open.
	const { isChecking } = useAuthGuard({ userLoginInfo, mode: 'protected' });

	if (isChecking || !userLoginInfo) return null;

	const canToggleSidebar = isDesktop;
	const sidebarCollapsed = collapseSideNav || !canToggleSidebar;

	// Pruning the menu hides an entry; it does not stop a typed URL. The whole branch is re-checked,
	// not just the leaf, so a child with no `access` of its own still inherits its parent's.
	const branch = findRouteBranch(routes, pathname);
	const routeAllowed = branch.every((route) => can(route.access));

	return (
		<div {...boxProps} className={cn('min-h-dvh bg-surface-secondary text-text-primary', boxProps?.className)}>
			<Header />

			<div className='flex md:gap-2 md:px-2 md:pb-2'>
				<SideNav
					collapsed={sidebarCollapsed}
					canToggle={canToggleSidebar}
					boxProps={{
						className: cn(
							// Panels are lifted paper: a soft shadow carries the separation and the border is only
							// there to keep the edge crisp on a low-contrast surface.
							'hidden md:flex flex-col shrink-0 transition-[width] duration-300 ease-in-out h-[calc(100dvh-76px)] bg-surface-primary rounded-2xl border border-divider/20 shadow-sm overflow-hidden',
							sidebarCollapsed ? 'w-16' : 'w-64',
						),
					}}
				/>

				<motion.main
					variants={motionPresets.fadeUp(0, motionPresets.DURATION.base, motionPresets.DISTANCE.sm)}
					initial={reduceMotion ? false : 'hidden'}
					animate='visible'
					className='h-[calc(100dvh-56px)] min-w-0 flex-1 overflow-y-auto bg-transparent p-3 md:h-[calc(100dvh-76px)] md:p-0'
				>
					<div className='min-h-full rounded-2xl border border-divider/30 bg-surface-primary p-4 shadow-sm sm:p-5 md:p-6'>
						{routeAllowed ? children : <NotAccess />}
					</div>
				</motion.main>
			</div>

			{showLogoutModal && <LogoutModal />}
		</div>
	);
};

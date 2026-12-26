'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { images } from '@/assets/images';
import { PrimaryDrawer } from '@/components/atom';
import { siteConfig } from '@/lib/site-config';
import { cn } from '@/lib/utils';
import * as template_dashboard from '@/zustand/template/dashboard';
import * as universal_breakpoint from '@/zustand/universal/breakpoint';

import { RouteMenu } from '../../components';

export type MobileNavProps = {
	boxProps?: React.ComponentProps<'div'>;
};

export const MobileNav: React.FC<MobileNavProps> = ({ boxProps }) => {
	const collapseMobileNav = template_dashboard.useStore((s) => s.collapseMobileNav);
	const collapseSideNav = template_dashboard.useStore((s) => s.collapseSideNav);
	const isMobile = universal_breakpoint.useStore((s) => s.isMobile);
	const isTablet = universal_breakpoint.useStore((s) => s.isTablet);
	const pathname = usePathname();

	useEffect(() => {
		template_dashboard.changeScope.state({ collapseMobileNav: true });
	}, [pathname]);

	const show = isMobile || isTablet ? !collapseMobileNav : collapseSideNav && !collapseMobileNav;

	return show ? (
		<PrimaryDrawer
			onClose={() => template_dashboard.changeScope.state({ collapseMobileNav: true })}
			size='sm'
			body={() => (
				<div {...boxProps} className={cn('pt-12', boxProps?.className)}>
					<div className='flex items-center gap-2.5 border-b border-divider/20 px-4 pb-3'>
						<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/25 bg-primary/10'>
							<img alt='logo' src={images.primaryLogo?.src || ''} className='h-6 w-6 object-contain' />
						</div>
						<span className='select-none text-sm font-semibold text-text-primary'>{siteConfig.name}</span>
					</div>

					<RouteMenu collapsed={false} />
				</div>
			)}
		/>
	) : null;
};

'use client';

import { motion } from 'framer-motion';
import { ChevronLeft, User2 } from 'lucide-react';

import { motionPresets } from '@/lib';
import * as template_dashboard from '@/zustand/template/dashboard';
import * as universal_account from '@/zustand/universal/account';

import { MobileNav, RouteMenu } from '../../components';

type SideNavProps = {
	collapsed: boolean;
	canToggle: boolean;
	boxProps?: React.ComponentProps<'aside'>;
};

export const SideNav: React.FC<SideNavProps> = ({ collapsed, canToggle, boxProps }) => {
	const userLoginInfo = universal_account.useStore((s) => s.userLoginInfo);

	return (
		<>
			<aside {...boxProps}>
				{/* ─── Toggle header ─────────────────────────────────── */}
				{collapsed ? (
					<div className='flex items-center justify-center border-b border-divider/20 py-3.5'>
						{canToggle ? (
							<motion.button
								whileHover={motionPresets.hoverPop}
								whileTap={motionPresets.tap}
								className='rounded-lg p-1.5 text-text-tertiary transition-colors duration-200 hover:bg-surface-tertiary hover:text-text-primary'
								onClick={() => template_dashboard.changeScope.state({ collapseSideNav: false })}
								aria-label='باز کردن سایدبار'
							>
								<ChevronLeft size={16} strokeWidth='2' />
							</motion.button>
						) : (
							<div
								className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-linear-to-br from-primary/15 to-secondary/10'
								aria-hidden='true'
							>
								<User2 size={17} strokeWidth='1.5' className='text-primary' />
							</div>
						)}
					</div>
				) : (
					<div className='animate-fade-up flex items-center gap-3 border-b border-divider/20 px-3 py-3'>
						<div className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-linear-to-br from-primary/15 to-secondary/10'>
							<User2 size={17} strokeWidth='1.5' className='text-primary' />
						</div>
						<div className='min-w-0 flex-1'>
							<p className='truncate text-sm font-semibold text-text-primary'>
								{[userLoginInfo?.firstName, userLoginInfo?.lastName].filter(Boolean).join(' ') ||
									userLoginInfo?.username ||
									'کاربر سامانه'}
							</p>
							<p className='mt-0.5 truncate text-xs text-text-tertiary'>{userLoginInfo?.roleName || 'راهبر سامانه'}</p>
						</div>
						<motion.button
							whileHover={motionPresets.hoverPop}
							whileTap={motionPresets.tap}
							className='shrink-0 rounded-lg p-1.5 text-text-tertiary transition-colors duration-200 hover:bg-surface-tertiary hover:text-text-primary'
							onClick={() => template_dashboard.changeScope.state({ collapseSideNav: true })}
							aria-label='بستن سایدبار'
						>
							<ChevronLeft size={16} strokeWidth='2' className='rotate-180' />
						</motion.button>
					</div>
				)}

				{/* ─── Navigation ─────────────────────────────────────── */}
				<div className='scrollbar-hidden flex-1 overflow-x-hidden overflow-y-auto'>
					<RouteMenu collapsed={collapsed} />
				</div>
			</aside>

			<MobileNav />
		</>
	);
};

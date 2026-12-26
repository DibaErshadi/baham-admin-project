'use client';

import { Menu, Power } from 'lucide-react';

import { images } from '@/assets/images';
import { ToggleThemeButton } from '@/components/molecule';
import { siteConfig } from '@/lib/site-config';
import { cn } from '@/lib/utils';
import * as template_dashboard from '@/zustand/template/dashboard';

export type HeaderProps = {
	boxProps?: React.ComponentProps<'header'>;
};

export const Header: React.FC<HeaderProps> = ({ boxProps }) => {
	return (
		<header
			{...boxProps}
			className={cn(
				'sticky top-0 z-40 flex h-14 items-center justify-between bg-surface-secondary/75 px-4 backdrop-blur-xl md:h-15 md:px-5',
				boxProps?.className,
			)}
		>
			{/* ─── Start ─────────────────────────────────────────── */}
			<div className='flex shrink-0 items-center gap-3'>
				<button
					type='button'
					className='rounded-lg p-2 text-text-secondary transition-colors duration-200 hover:bg-surface-tertiary md:hidden'
					onClick={() => template_dashboard.changeScope.state({ collapseMobileNav: false })}
					aria-label='باز کردن منو'
				>
					<Menu strokeWidth='1.5' size={20} />
				</button>

				<div className='flex items-center gap-2.5'>
					<div className='flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10'>
						<img alt='logo' src={images.primaryLogo?.src || ''} className='h-6 w-6 object-contain' />
					</div>
					<span className='hidden select-none text-base font-bold tracking-tight text-text-primary sm:block'>
						{siteConfig.name}
					</span>
				</div>
			</div>

			{/* ─── End ───────────────────────────────────────────── */}
			<div className='flex shrink-0 items-center gap-1'>
				<ToggleThemeButton boxProps={{ className: 'hover:scale-105 transition-transform duration-200' }} />

				<div className='mx-1.5 h-5 w-px bg-divider/25' />

				<button
					type='button'
					className='flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-text-tertiary transition-colors duration-200 hover:bg-danger/10 hover:text-danger'
					onClick={() => template_dashboard.changeScope.state({ showLogoutModal: true })}
					aria-label='خروج از حساب'
				>
					<Power size={16} strokeWidth='1.5' />
					<span className='hidden sm:block'>خروج</span>
				</button>
			</div>
		</header>
	);
};

'use client';

import type { Variants } from 'framer-motion';
import { motion, useReducedMotion } from 'framer-motion';
import { Gauge, Layers, ShieldCheck, Sparkles } from 'lucide-react';

import { images } from '@/assets/images';
import { PageLoader } from '@/components/atom';
import { ToggleThemeButton } from '@/components/molecule';
import { useAuthGuard } from '@/hooks';
import { motionPresets } from '@/lib';
import { siteConfig } from '@/lib/site-config';
import { cn } from '@/lib/utils';
import * as universal_account from '@/zustand/universal/account';

// ─── Types ──────────────────────────────────────────────────────────────────

export type SignTemplateProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'div'>;
};

// ─── Data ───────────────────────────────────────────────────────────────────

const features = [
	{ icon: Layers, title: 'مدیریت یکپارچه', desc: 'همه ابزارها در یک داشبورد منسجم' },
	{ icon: Gauge, title: 'گزارش‌های لحظه‌ای', desc: 'تحلیل داده‌ها به‌صورت زنده' },
	{ icon: ShieldCheck, title: 'امنیت و دسترسی امن', desc: 'محافظت چندلایه از حساب شما' },
];

// ─── Component ──────────────────────────────────────────────────────────────

export const SignTemplate: React.FC<SignTemplateProps> = ({ children, boxProps }) => {
	const userLoginInfo = universal_account.useStore((s) => s.userLoginInfo);
	const reduceMotion = useReducedMotion();

	// UX fallback only — `app/(sign)/layout.tsx` already bounces a valid server session.
	const { isChecking } = useAuthGuard({ userLoginInfo, mode: 'guest' });

	if (isChecking) return <PageLoader />;

	// ─── Computed ────────────────────────────────────────────────────────────

	const motionProps = (variants: Variants) => (reduceMotion ? {} : { variants, initial: 'hidden', animate: 'visible' });

	return (
		<div
			{...boxProps}
			className={cn(
				'relative grid min-h-dvh overflow-hidden bg-surface-secondary text-text-primary lg:grid-cols-2',
				boxProps?.className,
			)}
		>
			<ToggleThemeButton boxProps={{ className: 'absolute top-4 inset-e-4 z-30' }} />

			{/* ─── Brand panel (start in RTL, desktop only) ───────────── */}
			<div className='relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-primary via-primary-active to-primary-hover p-12 text-on-primary lg:flex'>
				<div className='pointer-events-none absolute inset-0'>
					<div className='absolute -top-24 -inset-s-16 size-80 rounded-full bg-on-primary/10 blur-3xl' />
					<div className='absolute -inset-e-20 bottom-0 size-96 rounded-full bg-secondary/25 blur-3xl' />
					<div className='absolute inset-e-1/4 top-1/3 size-64 rounded-full bg-on-primary/8 blur-3xl' />
				</div>

				<motion.div {...motionProps(motionPresets.fadeUp(0, 0.5, 12))} className='relative flex items-center gap-3'>
					<span className='flex size-12 items-center justify-center rounded-2xl border border-on-primary/20 bg-on-primary/12 backdrop-blur-md'>
						<img alt='logo' src={images.primaryLogo?.src || ''} className='h-8 w-8 object-contain' />
					</span>
					<span className='text-lg font-bold'>{siteConfig.name}</span>
				</motion.div>

				<div className='relative space-y-8'>
					<motion.div {...motionProps(motionPresets.fadeUp(0.05, 0.5, 12))}>
						<div className='mb-5 inline-flex items-center gap-1.5 rounded-full border border-on-primary/15 bg-on-primary/10 px-3 py-1.5 text-xs font-medium backdrop-blur-md'>
							<Sparkles size={14} />
							پلتفرم مدیریت یکپارچه
						</div>
						<h1 className='max-w-sm text-3xl font-extrabold tracking-tight'>به سادگی، کسب‌وکار خود را مدیریت کنید</h1>
						<p className='mt-3 max-w-sm text-sm text-on-primary/80'>
							ورود به فضای کاری امن و سریع — همه‌چیز یکجا، در دسترس و قابل اعتماد.
						</p>
					</motion.div>

					<ul className='space-y-4'>
						{features.map((f, i) => {
							const Icon = f.icon;
							return (
								<motion.li
									key={f.title}
									{...motionProps(motionPresets.fadeRight(0.1 + i * 0.08, 0.4, 16))}
									className='flex items-start gap-3'
								>
									<span className='mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-on-primary/20 bg-on-primary/12 backdrop-blur-md'>
										<Icon size={18} strokeWidth={1.8} />
									</span>
									<div>
										<p className='text-sm font-semibold'>{f.title}</p>
										<p className='text-xs text-on-primary/75'>{f.desc}</p>
									</div>
								</motion.li>
							);
						})}
					</ul>
				</div>

				<motion.p {...motionProps(motionPresets.fadeUp(0.2, 0.5, 12))} className='relative text-xs text-on-primary/60'>
					تمامی حقوق برای {siteConfig.name} محفوظ است.
				</motion.p>
			</div>

			{/* ─── Form panel (end in RTL) ─────────────────────────────── */}
			<div className='relative z-10 flex flex-col items-center justify-center overflow-hidden px-5 py-10 sm:px-8'>
				<div className='bg-dots pointer-events-none absolute inset-0 opacity-70' aria-hidden='true' />
				<div
					className='pointer-events-none absolute -top-32 -inset-e-24 size-96 rounded-full bg-primary/12 blur-3xl'
					aria-hidden='true'
				/>
				<div
					className='pointer-events-none absolute -bottom-40 -inset-s-24 size-96 rounded-full bg-secondary/10 blur-3xl'
					aria-hidden='true'
				/>

				<div className='relative mb-8 flex items-center gap-2.5 lg:hidden'>
					<span className='flex size-11 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10'>
						<img alt='logo' src={images.primaryLogo?.src || ''} className='h-7 w-7 object-contain' />
					</span>
					<span className='text-lg font-bold tracking-tight'>{siteConfig.name}</span>
				</div>

				<motion.div {...motionProps(motionPresets.fadeUp(0, 0.45, 12))} className='relative w-full max-w-md'>
					{children}
				</motion.div>
			</div>
		</div>
	);
};

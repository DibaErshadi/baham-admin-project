'use client';

import { CheckCircle2, Layers, Lock, Server } from 'lucide-react';

import { PageHeader } from '@/components/molecule';
import { cn } from '@/lib/utils';

export type DashboardProps = {
	boxProps?: React.ComponentProps<'div'>;
};

const setupChecklist = [
	{
		icon: Server,
		title: 'اتصال واقعی بک‌اند',
		description: 'مسیرهای BFF با قرارداد `/api/v1` و پاسخ استاندارد `{ success, data, message }` هم‌تراز شده‌اند.',
	},
	{
		icon: Lock,
		title: 'نشست امن بدون Mock',
		description: 'توکن در کوکی رمزگذاری‌شدهٔ `httpOnly` نگهداری می‌شود و کدهای آزمایشی حذف شده‌اند.',
	},
	{
		icon: Layers,
		title: 'آمادهٔ توسعهٔ پلن‌به‌پلن',
		description: 'اسلایس‌های نمونه پاک شده‌اند و لایه‌های خدمات، استور و کامپوننت آمادهٔ پیاده‌سازی پنل‌ها هستند.',
	},
];

const readyFeatures = [
	'چیدمان RTL و واکنش‌گرا',
	'پوستهٔ روشن و تیره',
	'احراز هویت واقعی BFF',
	'آپلود و دانلود فایل باینری (GET/POST)',
];

export const Dashboard: React.FC<DashboardProps> = ({ boxProps }) => {
	return (
		<div {...boxProps} className={cn('flex flex-col gap-5', boxProps?.className)}>
			<PageHeader title='پیشخوان هم‌نشین' description='زیرساخت فرانت‌اند برای اتصال به سرویس‌های واقعی بک‌اند آماده است.' />

			<div className='grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.55fr)]'>
				<section
					aria-labelledby='workspace-status-title'
					className='rounded-2xl border border-divider/30 bg-surface-secondary p-4 sm:p-6'
				>
					<h2 id='workspace-status-title' className='mb-4 text-lg font-bold text-text-primary'>
						وضعیت زیرساخت
					</h2>

					<ol className='grid gap-3 lg:grid-cols-3'>
						{setupChecklist.map(({ icon: Icon, title, description }) => (
							<li key={title} className='rounded-xl border border-divider/30 bg-surface-primary p-4 shadow-xs'>
								<span className='mb-3 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary'>
									<Icon aria-hidden='true' size={19} strokeWidth={1.7} />
								</span>
								<h3 className='font-bold text-text-primary'>{title}</h3>
								<p className='mt-1 text-xs text-text-secondary'>{description}</p>
							</li>
						))}
					</ol>
				</section>

				<aside className='rounded-2xl border border-divider/30 bg-surface-secondary p-5'>
					<h2 className='text-lg font-bold text-text-primary'>امکانات پایه</h2>
					<ul className='mt-4 space-y-3'>
						{readyFeatures.map((feature) => (
							<li key={feature} className='flex items-center gap-2.5 text-sm text-text-secondary'>
								<CheckCircle2 aria-hidden='true' className='shrink-0 text-success' size={17} strokeWidth={1.8} />
								{feature}
							</li>
						))}
					</ul>
				</aside>
			</div>
		</div>
	);
};

import Link from 'next/link';

import * as paths from '@/lib/paths';

export default function NotFound() {
	return (
		<div className='flex min-h-dvh items-center justify-center bg-surface-secondary px-4'>
			<div className='flex w-full max-w-md flex-col items-center gap-4 rounded-2xl border border-divider/30 bg-surface-primary p-8 text-center shadow-sm'>
				<p className='text-5xl font-bold text-text-tertiary'>۴۰۴</p>
				<h1 className='text-xl font-bold text-text-primary'>صفحه مورد نظر یافت نشد</h1>
				<p className='text-sm text-text-secondary'>آدرسی که دنبال آن می‌گردید وجود ندارد یا جابه‌جا شده است.</p>
				<Link
					href={paths.home()}
					className='mt-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover'
				>
					بازگشت به خانه
				</Link>
			</div>
		</div>
	);
}

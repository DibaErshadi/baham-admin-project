'use client';

import { useEffect } from 'react';

import { siteConfig } from '@/lib/site-config';

type GlobalErrorProps = {
	error: Error & { digest?: string };
	reset: () => void;
};

export default function GlobalError({ error, reset }: GlobalErrorProps) {
	useEffect(() => {
		console.error(error);
	}, [error]);

	return (
		<html lang={siteConfig.lang} dir={siteConfig.dir}>
			<body className='flex min-h-dvh items-center justify-center bg-surface-secondary px-4 text-text-primary'>
				<div className='flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border border-divider/30 bg-surface-primary p-8 text-center shadow-sm'>
					<p className='text-4xl font-bold text-danger'>خطای سیستمی</p>
					<p className='text-sm text-text-secondary'>
						مشکلی در اجرای سامانه پیش آمد. لطفاً صفحه را دوباره بارگذاری کنید.
					</p>
					<button
						type='button'
						onClick={reset}
						className='rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover'
					>
						تلاش مجدد
					</button>
				</div>
			</body>
		</html>
	);
}

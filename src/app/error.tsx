'use client';

import { useEffect } from 'react';

type ErrorProps = {
	error: Error & { digest?: string };
	reset: () => void;
};

export default function AppError({ error, reset }: ErrorProps) {
	useEffect(() => {
		console.error(error);
	}, [error]);

	const detail =
		process.env.NODE_ENV === 'development' && error.message
			? error.message
			: 'مشکلی در بارگذاری این بخش پیش آمد. لطفاً دوباره تلاش کنید.';

	return (
		<div className='flex min-h-dvh items-center justify-center bg-surface-secondary px-4'>
			<div className='flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border border-divider/30 bg-surface-primary p-8 text-center shadow-sm'>
				<p className='text-4xl font-bold text-danger'>خطا</p>
				<p className='text-sm text-text-secondary'>{detail}</p>
				<button
					type='button'
					onClick={reset}
					className='rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover'
				>
					تلاش مجدد
				</button>
			</div>
		</div>
	);
}

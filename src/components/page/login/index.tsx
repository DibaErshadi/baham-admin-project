'use client';

import { useRouter } from 'next/navigation';

import { Login as LoginOrganism } from '@/components/organism';
import * as paths from '@/lib/paths';
import { cn } from '@/lib/utils';

export type LoginProps = { boxProps?: React.ComponentProps<'div'> };

export const Login: React.FC<LoginProps> = ({ boxProps }) => {
	const router = useRouter();

	// ─── Handlers ─────────────────────────────────────────────────
	const onOkHandler = () => router.push(paths.home());

	return (
		<div {...boxProps} className={cn('w-full', boxProps?.className)}>
			<LoginOrganism
				onOk={onOkHandler}
				boxProps={{
					className:
						'w-full rounded-2xl border border-divider/20 bg-surface-primary px-6 py-8 shadow-xl sm:px-8 sm:py-10',
				}}
			/>
		</div>
	);
};

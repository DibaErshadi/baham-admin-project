'use client';

import { FramerAnimate } from '@/components/atom';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

export type HomeProps = {
	boxProps?: React.ComponentProps<'div'>;
};

/** Minimal starter home page template — adapt or wire to `src/app/(public)/page.tsx` when needed. */
export const Home: React.FC<HomeProps> = ({ boxProps }) => {
	return (
		<div {...boxProps} className={cn('p-6', boxProps?.className)}>
			<FramerAnimate variants={motionPresets.fadeUp(0, motionPresets.DURATION.base, motionPresets.DISTANCE.md)}>
				<h1 className='text-2xl font-bold text-text-primary'>صفحه اصلی</h1>
			</FramerAnimate>
		</div>
	);
};

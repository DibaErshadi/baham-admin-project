'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { AnimatePresence, motion } from 'framer-motion';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';
import * as universal_navigation from '@/zustand/universal/navigation';

export type RouteProgressProps = {
	boxProps?: React.ComponentProps<'div'>;
};

// Cookie-reading routes are dynamic (`ƒ`), so a click can wait on a full RSC round-trip before React
// commits the new tree. The bar trickles toward the end without ever reaching it — real progress
// is unknowable — and snaps closed the moment the route commits.
const TRICKLE_DURATION = 8;
const TRICKLE_TARGET = 0.9;

// Safety net for a navigation that never reports completion (aborted fetch, unmounted trigger).
const TIMEOUT = 20_000;

export const RouteProgress: React.FC<RouteProgressProps> = ({ boxProps }) => {
	const isNavigating = universal_navigation.useStore((s) => s.isNavigating);
	const pathname = usePathname();

	// A changed pathname means the new route already committed, whatever the trigger reported.
	useEffect(() => {
		universal_navigation.actions.complete();
	}, [pathname]);

	useEffect(() => {
		if (!isNavigating) return;

		const timer = setTimeout(() => universal_navigation.actions.complete(), TIMEOUT);
		return () => clearTimeout(timer);
	}, [isNavigating]);

	return (
		<div
			{...boxProps}
			aria-hidden='true'
			className={cn('pointer-events-none fixed inset-x-0 top-0 z-700 h-1 overflow-hidden', boxProps?.className)}
		>
			<AnimatePresence>
				{isNavigating && (
					<motion.div
						initial={{ scaleX: 0, opacity: 1 }}
						animate={{ scaleX: TRICKLE_TARGET }}
						exit={{
							scaleX: 1,
							opacity: 0,
							// Inline transition: the trickle easing above would otherwise stretch the
							// hand-off to 100% across its own multi-second duration.
							transition: {
								scaleX: { duration: motionPresets.DURATION.fast, ease: motionPresets.EASE_OUT },
								opacity: { duration: motionPresets.DURATION.base, delay: motionPresets.DURATION.fast },
							},
						}}
						transition={{ scaleX: { duration: TRICKLE_DURATION, ease: motionPresets.EASE_OUT } }}
						className='h-full w-full origin-right rounded-s-full bg-primary'
					/>
				)}
			</AnimatePresence>
		</div>
	);
};

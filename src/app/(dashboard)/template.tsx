'use client';

import { motion, useReducedMotion } from 'framer-motion';

import { motionPresets } from '@/lib';

export default function DashboardPageTransition({ children }: { children: React.ReactNode }) {
	const reduceMotion = useReducedMotion();

	if (reduceMotion) return <>{children}</>;

	return (
		<motion.div variants={motionPresets.pageTransition} initial='hidden' animate='visible' className='h-full'>
			{children}
		</motion.div>
	);
}

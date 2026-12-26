'use client';

import { motion, useReducedMotion } from 'framer-motion';

import { motionPresets } from '@/lib';

export default function AuthPageTransition({ children }: { children: React.ReactNode }) {
	const reduceMotion = useReducedMotion();

	if (reduceMotion) return <>{children}</>;

	return (
		<motion.div variants={motionPresets.pageTransition} initial='hidden' animate='visible'>
			{children}
		</motion.div>
	);
}

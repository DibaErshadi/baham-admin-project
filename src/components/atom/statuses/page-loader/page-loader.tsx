'use client';

import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PageLoaderSize = 'sm' | 'md' | 'lg';

export type PageLoaderProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	label?: string;
	size?: PageLoaderSize;
	fullscreen?: boolean;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PageLoader: React.FC<PageLoaderProps> = ({
	boxProps,
	//
	label = 'در حال بارگذاری…',
	size = 'md',
	fullscreen = true,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const sizeMap: Record<PageLoaderSize, { ring: string; icon: string; label: string; gap: string }> = {
		sm: { ring: 'size-9', icon: 'size-5', label: 'text-xs', gap: 'gap-2' },
		md: { ring: 'size-12', icon: 'size-6', label: 'text-sm', gap: 'gap-4' },
		lg: { ring: 'size-16', icon: 'size-8', label: 'text-base', gap: 'gap-5' },
	};

	const dims = sizeMap[size];

	// A card-scoped loader needs a positioned ancestor; the fullscreen one owns the viewport.
	const layoutClass = fullscreen
		? 'fixed inset-0 z-300 bg-surface-secondary'
		: 'absolute inset-0 z-10 bg-surface-primary/70 backdrop-blur-xs';

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(layoutClass, 'flex items-center justify-center', boxProps?.className)}>
			<div className={cn('relative flex flex-col items-center', dims.gap)}>
				<span className={cn('relative flex items-center justify-center', dims.ring)}>
					<span className='absolute inset-0 animate-ping rounded-full bg-primary/15' />
					<span className='absolute inset-0 rounded-full border border-primary/30' />
					<motion.span
						className={cn('flex items-center justify-center', dims.ring)}
						animate={{ rotate: 360 }}
						transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
					>
						<Loader2 className={cn('text-primary', dims.icon)} strokeWidth={2.25} />
					</motion.span>
				</span>

				{label && (
					<motion.p
						className={cn('font-medium text-text-secondary', dims.label)}
						variants={motionPresets.fade(0.2)}
						initial='hidden'
						animate='visible'
					>
						{label}
					</motion.p>
				)}
			</div>
		</div>
	);
};

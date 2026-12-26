'use client';

import { motion } from 'framer-motion';
import { RotateCcw, TriangleAlert } from 'lucide-react';

import { PrimaryButton } from '@/components/atom';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type ContentFailedSize = 'sm' | 'md' | 'lg';
export type ContentFailedVariant = 'overlay' | 'inline';

export type ContentFailedProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	title?: string;
	description?: string;
	size?: ContentFailedSize;
	variant?: ContentFailedVariant;
	onReload?: (() => void) | null;
	reloadLabel?: string;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const ContentFailed: React.FC<ContentFailedProps> = ({
	boxProps,
	//
	title = 'خطایی پیش آمده',
	description,
	size = 'md',
	variant = 'overlay',
	onReload = null,
	reloadLabel = 'تلاش مجدد',
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const sizeMap: Record<ContentFailedSize, { card: string; icon: string; glyph: number; title: string }> = {
		sm: { card: 'gap-2 px-4 py-3', icon: 'size-9', glyph: 18, title: 'text-xs' },
		md: { card: 'gap-3 px-5 py-4', icon: 'size-11', glyph: 22, title: 'text-sm' },
		lg: { card: 'gap-4 px-6 py-5', icon: 'size-14', glyph: 28, title: 'text-base' },
	};

	const dims = sizeMap[size];

	// The overlay sits on a positioned ancestor (`ContentLoader` supplies it inside `PrimaryCard`).
	const layoutClass =
		variant === 'overlay' ? 'absolute inset-0 z-10 bg-surface-primary/70 backdrop-blur-xs' : 'relative w-full py-6';

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div
			{...boxProps}
			role='alert'
			className={cn(layoutClass, 'flex select-none items-center justify-center p-4', boxProps?.className)}
		>
			<motion.div
				variants={motionPresets.scaleIn()}
				initial='hidden'
				animate='visible'
				className={cn(
					'flex max-w-sm flex-col items-center text-center',
					'rounded-xl border border-danger/25 bg-surface-primary shadow-sm',
					dims.card,
				)}
			>
				<span className={cn('flex items-center justify-center rounded-full bg-danger/10 text-danger', dims.icon)}>
					<TriangleAlert size={dims.glyph} strokeWidth={2} />
				</span>

				<div className={cn('font-bold text-text-primary', dims.title)}>{title}</div>
				{description && <p className='text-xs text-text-tertiary'>{description}</p>}

				{onReload && (
					<PrimaryButton
						variant='outline'
						color='danger'
						size='sm'
						content={reloadLabel}
						startIcon={<RotateCcw size={15} strokeWidth={2.25} />}
						onClick={onReload}
					/>
				)}
			</motion.div>
		</div>
	);
};

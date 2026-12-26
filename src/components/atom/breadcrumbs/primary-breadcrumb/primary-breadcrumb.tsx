'use client';

import { motion } from 'framer-motion';
import { ArrowRight, ChevronLeft } from 'lucide-react';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type BreadcrumbPath = {
	name: string;
	onClick?: () => void;
};

export type PrimaryBreadcrumbProps = {
	boxProps?: React.ComponentProps<typeof motion.div>;
	//
	paths: BreadcrumbPath[];
	onBack?: () => void;
	backTitle?: string;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryBreadcrumb: React.FC<PrimaryBreadcrumbProps> = ({
	boxProps,
	//
	paths = [],
	onBack,
	backTitle = 'بازگشت',
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const lastIndex = paths.length - 1;

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<motion.div
			{...boxProps}
			variants={motionPresets.staggerContainer(0.05)}
			initial='hidden'
			animate='visible'
			className={cn('flex items-center gap-3', boxProps?.className)}
		>
			{/*----- Leading accent / back -----*/}
			{onBack ? (
				<motion.button
					type='button'
					onClick={onBack}
					title={backTitle}
					aria-label={backTitle}
					variants={motionPresets.scaleIn()}
					whileTap={motionPresets.tap}
					className='group flex size-9 shrink-0 items-center justify-center rounded-xl border border-divider/70 bg-surface-secondary text-text-secondary transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-primary'
				>
					<ArrowRight size={18} strokeWidth={2} className='transition-transform group-hover:translate-x-0.5' />
				</motion.button>
			) : (
				<motion.span
					variants={motionPresets.slide('down', 0, motionPresets.DURATION.slow, motionPresets.DISTANCE.sm)}
					className='h-7 w-1.5 shrink-0 origin-top rounded-full bg-linear-to-b from-primary to-primary/40'
				/>
			)}

			{/*----- Trail -----*/}
			<nav className='flex min-w-0 items-center gap-1.5'>
				{paths.map((path, i) => {
					const isLast = i === lastIndex;
					const clickable = !isLast && !!path.onClick;

					return (
						<motion.div
							key={`${path.name}-${i}`}
							variants={motionPresets.staggerItem(motionPresets.DISTANCE.sm / 2)}
							className='flex min-w-0 items-center gap-1.5'
						>
							{isLast ? (
								<h2 className='truncate text-lg font-bold text-text-primary md:text-xl'>{path.name}</h2>
							) : (
								<button
									type='button'
									onClick={path.onClick}
									disabled={!clickable}
									className={cn(
										'truncate text-sm font-medium text-text-tertiary transition-colors',
										clickable ? 'cursor-pointer hover:text-primary' : 'cursor-default',
									)}
								>
									{path.name}
								</button>
							)}
							{!isLast && <ChevronLeft size={16} className='shrink-0 text-text-tertiary/60' />}
						</motion.div>
					);
				})}
			</nav>
		</motion.div>
	);
};

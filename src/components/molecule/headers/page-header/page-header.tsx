'use client';

import { motion } from 'framer-motion';

import type { BreadcrumbPath } from '@/components/atom';
import { PrimaryBreadcrumb } from '@/components/atom';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PageHeaderProps = {
	boxProps?: React.ComponentProps<'header'>;
	//
	title: React.ReactNode;
	description?: React.ReactNode;
	children?: React.ReactNode;
	paths?: BreadcrumbPath[];
	onBack?: () => void;
	backTitle?: string;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PageHeader: React.FC<PageHeaderProps> = ({
	boxProps,
	//
	title,
	description,
	children,
	paths,
	onBack,
	backTitle,
}) => {
	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<header
			{...boxProps}
			className={cn(
				'relative overflow-hidden rounded-2xl border border-divider/30 bg-surface-primary shadow-sm',
				boxProps?.className,
			)}
		>
			<div aria-hidden='true' className='absolute inset-y-0 inset-s-0 w-1 bg-primary' />

			<motion.div
				variants={motionPresets.staggerContainer(0.07)}
				initial='hidden'
				animate='visible'
				className='flex flex-col gap-4 px-4 py-2 sm:px-5 sm:py-3 md:flex-row md:items-center md:justify-between'
			>
				<div className='flex min-w-0 flex-col gap-2'>
					{paths && paths.length > 0 && (
						<motion.div variants={motionPresets.staggerItem(motionPresets.DISTANCE.sm)}>
							<PrimaryBreadcrumb paths={paths} onBack={onBack} backTitle={backTitle} />
						</motion.div>
					)}

					<motion.div
						variants={motionPresets.staggerItem(motionPresets.DISTANCE.sm)}
						className='flex min-w-0 flex-col gap-1'
					>
						<h1 className='text-lg font-bold text-text-primary sm:text-xl'>{title}</h1>
						{description && <div className='text-sm text-text-tertiary'>{description}</div>}
					</motion.div>
				</div>

				{children && (
					<motion.div
						variants={motionPresets.staggerItem(motionPresets.DISTANCE.sm)}
						className='flex w-full flex-wrap items-center gap-2 md:w-auto md:shrink-0'
					>
						{children}
					</motion.div>
				)}
			</motion.div>
		</header>
	);
};

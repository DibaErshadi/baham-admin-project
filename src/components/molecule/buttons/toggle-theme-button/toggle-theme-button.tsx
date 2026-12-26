'use client';

import { useEffect, useState } from 'react';

import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

export type ToggleThemeButtonProps = {
	boxProps?: React.ComponentProps<'div'>;
};

export const ToggleThemeButton: React.FC<ToggleThemeButtonProps> = ({ boxProps }) => {
	const { setTheme, resolvedTheme } = useTheme();
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	if (!mounted) {
		return (
			<div
				{...boxProps}
				className={cn('inline-flex h-8 w-16 animate-pulse rounded-xl bg-surface-tertiary/60', boxProps?.className)}
			/>
		);
	}

	const isDark = resolvedTheme === 'dark';

	const toggleHandler = () => {
		setTheme(isDark ? 'light' : 'dark');
	};

	return (
		<div {...boxProps} className={cn('inline-flex select-none', boxProps?.className)}>
			<button
				type='button'
				role='switch'
				aria-checked={isDark}
				aria-label={isDark ? 'فعال کردن پوسته روشن' : 'فعال کردن پوسته تیره'}
				onClick={toggleHandler}
				className={cn(
					'relative flex h-8 w-16 cursor-pointer items-center rounded-xl border border-divider/40 bg-surface-primary p-0.5 transition-colors duration-300',
					'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
					// The pill is 32px tall by design; the transparent `after` layer lifts the tap target to 44
					// without moving a pixel of the switch itself.
					"after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
				)}
			>
				<span className={cn('absolute inset-1 flex', isDark ? 'justify-start' : 'justify-end')} aria-hidden='true'>
					<motion.span
						layout
						transition={motionPresets.SPRING_SOFT}
						className={cn('size-6 rounded-full shadow-sm', isDark ? 'bg-primary/50' : 'bg-primary/10')}
					/>
				</span>

				<div className='relative z-10 flex size-full items-center justify-between'>
					<div className='flex size-7 items-center justify-center'>
						<Moon
							aria-hidden='true'
							size={15}
							className={cn(
								'transition-[color,transform] duration-300',
								isDark ? 'scale-110 text-primary' : 'scale-90 text-text-tertiary',
							)}
						/>
					</div>

					<div className='flex size-7 items-center justify-center'>
						<Sun
							aria-hidden='true'
							size={16}
							className={cn(
								'transition-[color,transform] duration-300',
								isDark ? 'scale-90 text-text-tertiary' : 'scale-110 text-tertiary',
							)}
						/>
					</div>
				</div>
			</button>
		</div>
	);
};

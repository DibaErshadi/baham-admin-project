'use client';

import { useEffect, useRef, useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, CopyX } from 'lucide-react';

import { ClipboardApi } from '@/helper';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type CopyButtonSize = 'sm' | 'md' | 'lg';
type CopyState = 'idle' | 'copied' | 'failed';

export type CopyButtonProps = {
	boxProps?: React.ComponentProps<'button'>;
	//
	value: string;
	size?: CopyButtonSize;
	label?: string;
	copiedLabel?: string;
	failedLabel?: string;
	title?: string;
	onCopied?: (value: string) => void;
	onFailed?: (value: string) => void;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const CopyButton: React.FC<CopyButtonProps> = ({
	boxProps,
	//
	value,
	size = 'md',
	label,
	copiedLabel = 'کپی شد',
	failedLabel = 'کپی نشد',
	title = 'کپی',
	onCopied,
	onFailed,
}) => {
	// ─── State ────────────────────────────────────────────────────────────────

	const [state, setState] = useState<CopyState>('idle');
	const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	useEffect(() => () => void (resetTimerRef.current && clearTimeout(resetTimerRef.current)), []);

	// ─── Computed ─────────────────────────────────────────────────────────────

	const iconSizeMap: Record<CopyButtonSize, number> = { sm: 14, md: 16, lg: 18 };
	const boxSizeMap: Record<CopyButtonSize, string> = { sm: 'size-3.5', md: 'size-4', lg: 'size-4.5' };
	const iconSize = iconSizeMap[size];

	const stateLabelMap: Record<CopyState, string | undefined> = {
		idle: label,
		copied: copiedLabel,
		failed: failedLabel,
	};
	const stateTitleMap: Record<CopyState, string> = { idle: title, copied: copiedLabel, failed: failedLabel };

	// ─── Handlers ─────────────────────────────────────────────────────────────

	// `stopPropagation` keeps a copy click from also firing an enclosing clickable row/card.
	const copyHandler = async (event: React.MouseEvent<HTMLButtonElement>) => {
		event.stopPropagation();
		if (!value) return;

		const ok = await ClipboardApi.writeText(value);

		setState(ok ? 'copied' : 'failed');
		if (ok) onCopied?.(value);
		else onFailed?.(value);

		if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
		resetTimerRef.current = setTimeout(() => setState('idle'), 1800);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<button
			{...boxProps}
			type='button'
			onClick={copyHandler}
			title={stateTitleMap[state]}
			aria-label={stateTitleMap[state]}
			className={cn(
				'inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md text-text-tertiary transition-colors',
				'hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
				label && 'px-2 py-1 text-xs',
				// Icon-only the button box is the icon box (14–18px) — far too small to tap. The transparent
				// `after` layer lifts the target to ~34–38px without shifting the dense table cells and token
				// rows this sits in.
				!label && "relative after:absolute after:-inset-2.5 after:content-['']",
				boxProps?.className,
			)}
		>
			<span className={cn('relative inline-flex items-center justify-center', boxSizeMap[size])}>
				<AnimatePresence mode='wait' initial={false}>
					<motion.span
						key={state}
						className='absolute inset-0 inline-flex items-center justify-center'
						initial={{ opacity: 0, scale: 0.6 }}
						animate={{ opacity: 1, scale: 1 }}
						exit={{ opacity: 0, scale: 0.6 }}
						transition={{ duration: motionPresets.DURATION.fast, ease: motionPresets.EASE_BACK }}
					>
						{state === 'copied' && <Check size={iconSize} className='text-success' />}
						{state === 'failed' && <CopyX size={iconSize} className='text-danger' />}
						{state === 'idle' && <Copy size={iconSize} />}
					</motion.span>
				</AnimatePresence>
			</span>
			{label && <span>{stateLabelMap[state]}</span>}
			<span className='sr-only' role='status' aria-live='polite'>
				{state === 'copied' ? copiedLabel : state === 'failed' ? failedLabel : ''}
			</span>
		</button>
	);
};

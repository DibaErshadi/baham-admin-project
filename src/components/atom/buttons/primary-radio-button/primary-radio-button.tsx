'use client';

import { useRef } from 'react';

import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

type ListItem = { name: string; value: string; [key: string]: unknown };

export type PrimaryRadioButtonProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	label?: string;
	labelClass?: string;
	//
	list?: ListItem[];
	value?: string | number;
	onChange?: ((item: ListItem) => void) | null;
	readOnly?: boolean;
	isVertical?: boolean;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryRadioButton: React.FC<PrimaryRadioButtonProps> = ({
	boxProps,
	//
	label,
	labelClass = '',
	//
	value = '',
	list = [],
	onChange = null,
	readOnly = false,
	isVertical = false,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const radiosRef = useRef<(HTMLButtonElement | null)[]>([]);
	const isInteractive = Boolean(onChange) && !readOnly;

	const activeIndex = list.findIndex((item) => item.value === value);
	// Nothing selected yet: only the first radio is tabbable, so the group is one tab stop either way.
	const tabbableIndex = activeIndex === -1 ? 0 : activeIndex;

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const changeHandle = (item?: ListItem) => {
		if (!isInteractive || !item) return;
		onChange?.(item);
	};

	// A radio group activates on focus (APG), unlike a listbox where Enter commits.
	const keyDownHandler = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (!isInteractive || list.length === 0) return;

		// Physical arrows, logical direction: the page is RTL, so Left advances a horizontal group.
		const forward = isVertical ? 'ArrowDown' : 'ArrowLeft';
		const backward = isVertical ? 'ArrowUp' : 'ArrowRight';

		const step = (event.key === forward && 1) || (event.key === backward && -1) || 0;
		const jump = (event.key === 'Home' && 0) || (event.key === 'End' && list.length - 1) || null;
		if (!step && jump === null) return;

		event.preventDefault();
		const next = jump !== null ? jump : (tabbableIndex + step + list.length) % list.length;

		changeHandle(list[next]);
		radiosRef.current[next]?.focus();
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div
				role='radiogroup'
				aria-label={label}
				aria-readonly={readOnly || undefined}
				onKeyDown={keyDownHandler}
				className={cn('flex w-full flex-wrap gap-2', isVertical ? 'flex-col' : 'items-center')}
			>
				{list.map((item, i) => {
					const isActive = value === item.value;

					return (
						<button
							key={i}
							type='button'
							role='radio'
							aria-checked={isActive}
							tabIndex={i === tabbableIndex ? 0 : -1}
							ref={(el) => {
								radiosRef.current[i] = el;
							}}
							onClick={() => changeHandle(item)}
							className={cn(
								'group flex items-center gap-2 rounded-md',
								isInteractive ? 'cursor-pointer' : 'cursor-default',
								'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-primary',
							)}
						>
							<span
								className={cn(
									'flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-surface-primary',
									'transition-transform duration-200 ease-premium',
									isInteractive && 'group-active:scale-90',
								)}
							>
								<span
									className={cn(
										'size-3 rounded-full bg-primary transition-transform duration-200 ease-bounce',
										isActive ? 'scale-100' : 'scale-0',
									)}
								/>
							</span>
							<span className={labelClass}>{item.name || ''}</span>
						</button>
					);
				})}
			</div>
		</div>
	);
};

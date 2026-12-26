'use client';

import type { ReactNode } from 'react';
import { Children, useEffect, useId, useRef, useState } from 'react';

import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

/** A header is a label, or a renderer that is handed the tab's own active state. */
export type PureTabHeader = string | ((isActive: boolean) => ReactNode);

export type PureTabProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'div'>;

	headers?: PureTabHeader[];
	activeTabIndex?: number | null;
	controlledTab?: boolean;
	onSelect?: null | ((index: number) => void);
	disabledIndexes?: number[];
	headerClass?: string;
	headerBgColor?: string;
	headerItemClass?: string;
	headerItemDeactiveClass?: string;
	headerItemActiveClass?: string;
	bodyClass?: string;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PureTab: React.FC<PureTabProps> = ({
	children,
	// box control
	boxProps,

	// custom props:
	headers = [],
	activeTabIndex = 0,
	controlledTab = false,
	onSelect = null,
	disabledIndexes = [],
	// styles
	headerClass = '',
	headerBgColor = '',

	headerItemClass = '',
	headerItemDeactiveClass = '',
	headerItemActiveClass = '',

	bodyClass = '',
}) => {
	// ─── State ────────────────────────────────────────────────────────────────

	const [activeIndex, setActiveIndex] = useState(activeTabIndex || (controlledTab ? null : 0));
	const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
	const baseId = useId();

	useEffect(() => {
		if (controlledTab) setActiveIndex(activeTabIndex);
	}, [activeTabIndex, controlledTab]);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const selectHandler = (i: number) => {
		if (disabledIndexes.includes(i)) return;
		if (!controlledTab) setActiveIndex(i);
		else if (controlledTab && onSelect) onSelect(i);
	};

	// Arrow keys move by visual order; the page is RTL, so `ArrowLeft` advances.
	const keyDownHandler = (event: React.KeyboardEvent<HTMLDivElement>) => {
		const step = (event.key === 'ArrowLeft' && 1) || (event.key === 'ArrowRight' && -1) || 0;
		const jump = (event.key === 'Home' && 0) || (event.key === 'End' && headers.length - 1) || null;
		if (!step && jump === null) return;

		event.preventDefault();
		const current = activeIndex ?? 0;

		let next = jump !== null ? jump : (current + step + headers.length) % headers.length;
		let guard = 0;
		while (disabledIndexes.includes(next) && guard < headers.length) {
			next = (next + (step || 1) + headers.length) % headers.length;
			guard += 1;
		}

		selectHandler(next);
		tabsRef.current[next]?.focus();
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div role='tablist' onKeyDown={keyDownHandler} className={cn(headerClass, headerBgColor)}>
				{headers.map((title, i) => {
					const isActive = i === activeIndex;
					const isDisabled = disabledIndexes.includes(i);

					return (
						<button
							key={i}
							type='button'
							role='tab'
							id={`${baseId}-tab-${i}`}
							aria-selected={isActive}
							aria-controls={`${baseId}-panel-${i}`}
							disabled={isDisabled}
							tabIndex={isActive ? 0 : -1}
							ref={(el) => {
								tabsRef.current[i] = el;
							}}
							onClick={() => selectHandler(i)}
							className={cn(
								headerItemClass,
								'transition-[background-color,border-color,color,transform] duration-200 ease-premium active:scale-95',
								isDisabled && 'cursor-not-allowed opacity-50',
								isActive ? headerItemActiveClass : headerItemDeactiveClass,
							)}
						>
							{typeof title === 'function' ? title(isActive) : title}
						</button>
					);
				})}
			</div>

			<div
				key={activeIndex}
				role='tabpanel'
				id={activeIndex !== null ? `${baseId}-panel-${activeIndex}` : undefined}
				aria-labelledby={activeIndex !== null ? `${baseId}-tab-${activeIndex}` : undefined}
				className={cn(bodyClass, 'animate-fade-up')}
			>
				{(activeIndex !== null && Children.toArray(children)[activeIndex]) || null}
			</div>
		</div>
	);
};

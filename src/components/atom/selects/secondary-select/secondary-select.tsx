'use client';

import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ChevronDown, X } from 'lucide-react';
import { createPortal } from 'react-dom';

import { useAnchoredPosition } from '@/hooks/use-anchored-position/use-anchored-position';
import { useDisclosure } from '@/hooks/use-disclosure/use-disclosure';
import { useListNavigation } from '@/hooks/use-list-navigation/use-list-navigation';
import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

const MENU_MAX_HEIGHT = 220;

export type SecondarySelectSelectedTone =
	| 'primary'
	| 'secondary'
	| 'tertiary'
	| 'success'
	| 'danger'
	| 'warning'
	| 'info'
	| 'neutral'
	| 'surface-primary'
	| 'surface-secondary'
	| 'surface-tertiary';

export type SecondarySelectRenderCtx<T> = {
	item: T | null;
	label: string;
	isOpen: boolean;
	disabled?: boolean;
	placeholder?: string;
};

export type SecondarySelectProps<T extends object> = {
	boxProps?: React.ComponentProps<'div'>;
	selectedItemProps?: React.ComponentProps<'div'>;
	renderSelected?: (ctx: SecondarySelectRenderCtx<T>) => React.ReactNode;

	placeholder?: string;
	size?: 'sm' | 'md';
	selectedTone?: SecondarySelectSelectedTone;
	disabled?: boolean;
	readOnly?: boolean;

	options?: T[];
	value?: string | number | null;
	onChange?: (item: T | null) => void;

	valueProperty?: keyof T;
	nameProperty?: keyof T | (keyof T)[];
	iconProperty?: keyof T;

	emptyOption?: boolean | string;
	noOptionLabel?: string;
	searchable?: boolean;
	PrefixIcon?: LucideIcon | ((item: T) => React.ReactNode);
};

export const SecondarySelect = <T extends object>({
	boxProps,
	selectedItemProps,
	renderSelected,
	placeholder = 'انتخاب کنید',
	size = 'md',
	selectedTone = 'secondary',
	options = [],
	value = null,
	onChange,
	valueProperty = 'value' as keyof T,
	nameProperty = 'name' as keyof T,
	iconProperty = 'icon' as keyof T,
	emptyOption = false,
	noOptionLabel = 'موردی یافت نشد',
	searchable = false,
	disabled,
	readOnly,
	PrefixIcon,
}: SecondarySelectProps<T>) => {
	const searchRef = useRef<HTMLInputElement>(null);

	const { isOpen, close, toggle } = useDisclosure();
	const [search, setSearch] = useState('');

	const isLocked = disabled || readOnly;
	const selectedToneMap: Record<SecondarySelectSelectedTone, { surface: string; text: string }> = {
		primary: { surface: 'bg-primary/10', text: 'text-primary' },
		secondary: { surface: 'bg-secondary/20', text: 'text-primary' },
		tertiary: { surface: 'bg-tertiary/10', text: 'text-tertiary' },
		success: { surface: 'bg-success/10', text: 'text-success' },
		danger: { surface: 'bg-danger/10', text: 'text-danger' },
		warning: { surface: 'bg-warning/10', text: 'text-warning' },
		info: { surface: 'bg-info/10', text: 'text-info' },
		neutral: { surface: 'bg-surface-tertiary', text: 'text-text-primary' },
		'surface-primary': { surface: 'bg-surface-primary', text: 'text-text-primary' },
		'surface-secondary': { surface: 'bg-surface-secondary', text: 'text-text-primary' },
		'surface-tertiary': { surface: 'bg-surface-tertiary', text: 'text-text-primary' },
	};

	const getValue = (opt?: T | null) => opt?.[valueProperty];
	const getName = (opt?: T | null): string =>
		!opt
			? ''
			: Array.isArray(nameProperty)
				? nameProperty
						.map((k) => opt[k] ?? '')
						.join(' ')
						.trim()
				: `${opt[nameProperty] ?? ''}`;

	const selectedItem = useMemo(() => options.find((o) => getValue(o) === value) ?? null, [options, value]);

	const filteredOptions = useMemo(
		() => (searchable && search ? options.filter((o) => getName(o).includes(search)) : options),
		[options, search, searchable],
	);

	const toggleMenu = () => {
		if (isLocked) return;
		toggle();
	};

	const selectHandler = (opt: T | null) => {
		if (isLocked) return;
		onChange?.(opt);
		setSearch('');
		close();
	};

	// Portaled menu: the wrapper is the trigger, so a press on either counts as inside. Escape closes it
	// too now — the document listener this replaces only handled clicks.
	const {
		surfaceRef: menuRef,
		triggerRef: wrapperRef,
		portalTarget,
	} = useOverlay<HTMLDivElement, HTMLButtonElement>({ open: isOpen, onClose: close });

	const { style: menuStyle, side: menuSide } = useAnchoredPosition<HTMLDivElement, HTMLButtonElement>({
		open: isOpen,
		surfaceRef: menuRef,
		triggerRef: wrapperRef,
		width: 'trigger',
		maxHeight: MENU_MAX_HEIGHT,
		gap: 4,
	});

	const { activeIndex, keyDownHandler, listId, getItemId, activeDescendantId } = useListNavigation({
		open: isOpen,
		itemCount: filteredOptions.length,
		onSelect: (index) => {
			const opt = filteredOptions[index];
			if (opt) selectHandler(opt);
		},
		onClose: close,
		onTypeahead: (query) => {
			const q = query.toLowerCase();
			const i = filteredOptions.findIndex((o) => getName(o).toLowerCase().startsWith(q));
			return i === -1 ? null : i;
		},
	});

	// A closed menu has nothing to move through, so the first arrow opens it.
	const triggerKeyDownHandler = (event: React.KeyboardEvent) => {
		if (isLocked) return;
		if (
			!isOpen &&
			(event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ')
		) {
			event.preventDefault();
			toggle();
			return;
		}
		keyDownHandler(event);
	};

	useEffect(() => {
		if (isOpen && searchable) searchRef.current?.focus();
	}, [isOpen, searchable]);

	const label = getName(selectedItem);

	const prefixIconRenderer = (item: T | null, size: number, colorClass = 'text-primary') => {
		if (!PrefixIcon || !item) return null;
		if (typeof PrefixIcon === 'function') return PrefixIcon(item);
		const Icon = PrefixIcon as LucideIcon;
		return <Icon size={size} strokeWidth={2.5} className={colorClass} />;
	};

	const paddingSize = size !== 'sm' ? 'px-3 py-2' : 'px-2 py-1';

	return (
		<div {...boxProps}>
			<button
				ref={wrapperRef}
				type='button'
				onClick={toggleMenu}
				onKeyDown={triggerKeyDownHandler}
				disabled={disabled}
				role='combobox'
				aria-haspopup='listbox'
				aria-expanded={isOpen}
				aria-controls={isOpen ? listId : undefined}
				aria-activedescendant={activeDescendantId}
				className={cn(
					'w-full text-start',
					'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-primary rounded-md',
					disabled ? 'cursor-not-allowed' : 'cursor-pointer',
				)}
			>
				{renderSelected ? (
					renderSelected({ item: selectedItem, label, isOpen, disabled, placeholder })
				) : (
					<div
						{...selectedItemProps}
						className={cn(
							'flex items-center justify-between gap-2 rounded-md border border-divider/20 bg-surface-primary transition-colors',
							size === 'sm' ? 'min-h-8' : 'min-h-10',
							paddingSize,
							isOpen && 'border-primary/30',
							selectedItem && selectedToneMap[selectedTone].surface,
							disabled ? 'bg-surface-tertiary opacity-75' : '',
							selectedItemProps?.className,
						)}
					>
						{prefixIconRenderer(selectedItem, 18, selectedToneMap[selectedTone].text)}
						<span
							className={cn(
								'truncate select-none',
								selectedItem ? selectedToneMap[selectedTone].text : 'text-text-tertiary',
							)}
						>
							{label || placeholder}
						</span>
						<ChevronDown size={18} className={cn('shrink-0 transition-transform', isOpen && 'rotate-180')} />
					</div>
				)}
			</button>

			{portalTarget &&
				createPortal(
					<AnimatePresence>
						{isOpen && (
							<motion.div
								ref={menuRef}
								id={listId}
								role='listbox'
								initial={{ opacity: 0, y: menuSide === 'top' ? 6 : -6 }}
								animate={{ opacity: 1, y: 0 }}
								exit={{ opacity: 0, y: menuSide === 'top' ? 6 : -6 }}
								transition={{ duration: motionPresets.DURATION.fast, ease: motionPresets.EASE }}
								style={menuStyle}
								className='z-400 overflow-y-auto rounded-md border border-divider/40 bg-surface-primary shadow-lg'
							>
								{searchable && (
									<div className='sticky top-0 border-b border-divider/40 bg-surface-primary/50 px-3 py-2'>
										<input
											ref={searchRef}
											className='w-full outline-none'
											placeholder='جستجو…'
											value={search}
											onChange={(e) => setSearch(e.target.value)}
										/>
									</div>
								)}

								{placeholder && selectedItem && (
									<div className='min-h-7 bg-divider/5 flex items-center text-text-tertiary/80 text-xs border-b border-divider/20 indent-2'>
										{placeholder}
									</div>
								)}

								{emptyOption && (
									<div
										className={cn(
											paddingSize,
											'flex cursor-pointer items-center gap-2 text-danger hover:bg-surface-primary/50',
										)}
										onClick={() => selectHandler(null)}
									>
										<X size={14} />
										{typeof emptyOption === 'string' ? emptyOption : 'پاک کردن'}
									</div>
								)}

								{filteredOptions.length === 0 && <div className={cn(paddingSize, 'opacity-50')}>{noOptionLabel}</div>}

								{filteredOptions.map((opt, i) => {
									const iconSrc = typeof opt[iconProperty] === 'string' ? opt[iconProperty] : '';
									return (
										<div
											key={`${getValue(opt) ?? i}`}
											id={getItemId(i)}
											role='option'
											aria-selected={getValue(opt) === value}
											onClick={() => selectHandler(opt)}
											className={cn(
												'flex cursor-pointer items-center gap-2 transition-colors hover:bg-surface-tertiary',
												paddingSize,
												getValue(opt) === value && 'bg-surface-primary/40',
												i === activeIndex && 'bg-surface-tertiary',
											)}
										>
											{prefixIconRenderer(opt, 16)}
											{iconSrc && <img src={iconSrc} alt='' className='h-4 w-4' loading='lazy' />}
											<span className='select-none'>{getName(opt)}</span>
										</div>
									);
								})}
							</motion.div>
						)}
					</AnimatePresence>,
					portalTarget,
				)}
		</div>
	);
};

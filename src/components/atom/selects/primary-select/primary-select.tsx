'use client';

import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Eraser, X } from 'lucide-react';
import { createPortal } from 'react-dom';

import type { PrimaryInputProps, StatusBadgeTone, StatusBadgeVariant } from '@/components/atom';
import { PrimaryCheckbox, PrimaryInput, StatusBadge } from '@/components/atom';
import { useAnchoredPosition } from '@/hooks/use-anchored-position/use-anchored-position';
import { useDisclosure } from '@/hooks/use-disclosure/use-disclosure';
import { useListNavigation } from '@/hooks/use-list-navigation/use-list-navigation';
import { useOverlay } from '@/hooks/use-overlay/use-overlay';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Menu position ──────────────────────────────────────────────────────────

const MENU_MAX_HEIGHT = 220;
const MENU_GAP = 4;
const VIEWPORT_MARGIN = 8;

export type PrimarySelectProps<T extends object> = Omit<
	PrimaryInputProps,
	'boxProps' | 'value' | 'onChange' | 'readOnly'
> & {
	boxProps?: React.ComponentProps<'div'>;
	inputBoxProps?: React.ComponentProps<'div'>;

	readOnly?: boolean;

	options?: T[];
	onSuffix?: (item: T | null) => React.ReactNode;
	value?: string | number | null;
	item?: T | null;
	onChange?: (item: T | null) => void;

	multiSelect?: boolean;
	multiSelectDisplayCount?: number;
	selectedItems?: T[];
	onMultiChange?: (items: T[]) => void;

	valueProperty?: keyof T;
	nameProperty?: keyof T | (keyof T)[];
	badgeProperty?: keyof T;
	badgeTone?: StatusBadgeTone;
	badgeVariant?: StatusBadgeVariant;
	iconProperty?: keyof T;

	emptyOption?: boolean | string;
	checkAll?: boolean;
	noOptionLabel?: string;
	searchable?: boolean;
	openOnFocus?: boolean;
};

export const PrimarySelect = <T extends object>({
	boxProps,
	inputBoxProps,
	options = [],
	onSuffix,
	value = null,
	item,
	onChange,

	multiSelect = false,
	multiSelectDisplayCount = 1,
	selectedItems = [],
	onMultiChange,

	valueProperty = 'value' as keyof T,
	nameProperty = 'name' as keyof T,
	badgeProperty = 'badge' as keyof T,
	badgeTone = 'primary',
	badgeVariant = 'soft',
	iconProperty = 'icon' as keyof T,

	emptyOption = false,
	checkAll,
	noOptionLabel = 'موردی یافت نشد',
	searchable = false,
	openOnFocus = true,

	disabled,
	readOnly,

	...inputProps
}: PrimarySelectProps<T>) => {
	const searchableRef = useRef<HTMLInputElement>(null);
	const { isOpen, open, close } = useDisclosure();

	// The menu is portaled out of the wrapper, so a press on either counts as inside. Escape closes it
	// too now — the document listener this replaces only handled clicks.
	const {
		surfaceRef: dropdownRef,
		triggerRef: wrapperRef,
		portalTarget,
	} = useOverlay<HTMLDivElement, HTMLDivElement>({ open: isOpen, onClose: close });

	const { style: menuStyle, side: menuSide } = useAnchoredPosition<HTMLDivElement, HTMLDivElement>({
		open: isOpen && !disabled,
		surfaceRef: dropdownRef,
		triggerRef: wrapperRef,
		width: 'trigger',
		maxHeight: MENU_MAX_HEIGHT,
		gap: MENU_GAP,
		viewportPadding: VIEWPORT_MARGIN,
	});

	const [search, setSearch] = useState('');

	const safeOptions = Array.isArray(options) ? options : [];
	const safeSelectedItems = Array.isArray(selectedItems) ? selectedItems : [];

	const getValue = (opt?: T | null) => {
		if (!opt || !valueProperty) return undefined;
		return opt?.[valueProperty];
	};

	const generateName = (opt?: T | null): string => {
		if (!opt) return '';
		if (Array.isArray(nameProperty))
			return nameProperty
				.map((k) => `${opt?.[k] ?? ''}`)
				.join(' ')
				.trim();
		return `${opt?.[nameProperty] ?? ''}`;
	};

	const selectedSingle = useMemo(() => {
		if (multiSelect) return null;

		if (item) {
			const itemValue = getValue(item);
			return safeOptions.find((o) => getValue(o) === itemValue) || null;
		}

		if (value !== null && value !== undefined) {
			return safeOptions.find((o) => getValue(o) === value) || null;
		}

		return null;
	}, [value, item, safeOptions, multiSelect]);

	const selectedMulti = useMemo(() => {
		if (!multiSelect) return [];
		return safeSelectedItems;
	}, [safeSelectedItems, multiSelect]);

	const displayValue = useMemo(() => {
		if (multiSelect) {
			if (!selectedMulti.length) return '';
			if (selectedMulti.length <= multiSelectDisplayCount) return selectedMulti.map(generateName).join('، ');

			const shown = selectedMulti.slice(0, multiSelectDisplayCount).map(generateName).join('، ');
			const remaining = selectedMulti.length - multiSelectDisplayCount;
			return `${shown} … +${remaining}`;
		}
		return generateName(selectedSingle || item);
	}, [selectedSingle, selectedMulti, multiSelectDisplayCount]);

	const filteredOptions = useMemo(() => {
		if (!searchable || !search) return safeOptions;
		return safeOptions.filter((o) => generateName(o).includes(search));
	}, [search, safeOptions]);

	// Declared before `selectHandler` so the hook's `onSelect` can reach it through a ref-free closure
	// created below; the trigger is what holds focus, so the handler is spread onto the input.
	const selectByIndex = (index: number) => {
		const opt = filteredOptions[index];
		if (opt) selectHandler(opt);
	};

	const { activeIndex, keyDownHandler, listId, getItemId, activeDescendantId } = useListNavigation({
		open: isOpen,
		itemCount: filteredOptions.length,
		onSelect: selectByIndex,
		onClose: close,
		onTypeahead: (query) => {
			const q = query.toLowerCase();
			const i = filteredOptions.findIndex((o) => generateName(o).toLowerCase().startsWith(q));
			return i === -1 ? null : i;
		},
	});

	// A closed menu cannot be navigated, so the first arrow opens it instead of moving anything.
	const triggerKeyDownHandler = (event: React.KeyboardEvent) => {
		if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter')) {
			event.preventDefault();
			openMenu();
			return;
		}
		keyDownHandler(event);
	};

	const isChecked = (opt: T) => {
		const val = getValue(opt);
		return safeSelectedItems.some((s) => getValue(s) === val);
	};

	const selectHandler = (opt: T | null) => {
		if (disabled || readOnly) return;

		if (multiSelect) {
			if (!opt) return;

			const val = getValue(opt);
			const exists = safeSelectedItems.some((s) => getValue(s) === val);

			const updated = exists ? safeSelectedItems.filter((s) => getValue(s) !== val) : [...safeSelectedItems, opt];

			onMultiChange?.(updated);
		} else {
			onChange?.(opt);
			close();
		}
	};

	const openMenu = () => {
		if (disabled) return;
		open();
	};

	const toggleMenu = () => {
		if (disabled) return;
		if (isOpen) close();
		else openMenu();
	};

	const triggerClickHandler = (event: React.MouseEvent<HTMLInputElement>) => {
		inputProps.elProps?.onClick?.(event);
		if (!event.defaultPrevented) openMenu();
	};

	useEffect(() => {
		if (isOpen && searchable) searchableRef?.current?.focus();
	}, [isOpen]);

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div ref={wrapperRef} className='relative'>
				<PrimaryInput
					{...inputProps}
					value={displayValue}
					readOnly
					disabled={disabled}
					onFocus={openOnFocus ? openMenu : undefined}
					elProps={{
						...inputProps?.elProps,
						role: 'combobox',
						'aria-haspopup': 'listbox',
						'aria-expanded': isOpen,
						'aria-controls': isOpen ? listId : undefined,
						'aria-activedescendant': activeDescendantId,
						onClick: triggerClickHandler,
						onKeyDown: triggerKeyDownHandler,
					}}
					suffix={
						<div className='flex items-center justify-center gap-1'>
							<ChevronDown
								className={cn('transition-transform duration-200 ease-premium', isOpen && 'rotate-180')}
								size={18}
								onClick={toggleMenu}
							/>
						</div>
					}
					boxProps={{
						...inputBoxProps,
						className: cn('cursor-pointer', inputBoxProps?.className),
					}}
				/>
			</div>

			{portalTarget &&
				createPortal(
					<AnimatePresence>
						{isOpen && !disabled && (
							<motion.div
								ref={dropdownRef}
								id={listId}
								role='listbox'
								aria-multiselectable={multiSelect || undefined}
								initial={{ opacity: 0, y: menuSide === 'top' ? 6 : -6, scale: 0.98 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: menuSide === 'top' ? 6 : -6, scale: 0.98 }}
								transition={{ duration: motionPresets.DURATION.fast, ease: motionPresets.EASE }}
								style={menuStyle}
								className={cn(
									'z-400 overflow-y-auto rounded-md border border-divider/40 bg-surface-secondary shadow-lg',
								)}
							>
								{emptyOption && !multiSelect && selectedSingle && (
									<div
										className='flex items-center gap-2 px-3 py-2 text-danger cursor-pointer hover:bg-danger/10 border-b border-divider/20'
										onClick={() => selectHandler(null)}
									>
										<X size={14} />
										{typeof emptyOption === 'string' ? emptyOption : 'پاک کردن'}
									</div>
								)}

								{searchable && (
									<div className='flex items-center sticky top-0 z-10 min-h-10 bg-surface-secondary w-full px-3 py-2 border-b border-divider/40'>
										{multiSelect && checkAll && selectedItems?.length < options?.length && (
											<PrimaryCheckbox
												boxProps={{ className: 'me-2' }}
												value={false}
												onChange={() => onMultiChange?.(options || [])}
											/>
										)}
										<input
											className='outline-none grow'
											placeholder='جستجو…'
											ref={searchableRef}
											value={search}
											// Focus moves here on open, so this input — not the trigger — is what the
											// arrow keys reach; without it they would just move the caret.
											role='combobox'
											aria-expanded
											aria-controls={listId}
											aria-activedescendant={activeDescendantId}
											onKeyDown={keyDownHandler}
											onChange={(e) => setSearch(e.target.value)}
										/>
										{multiSelect && emptyOption && !!selectedItems?.length && (
											<Eraser
												size={20}
												className='cursor-pointer text-danger/70 hover:text-danger shrink-0'
												onClick={() => onMultiChange?.([])}
											/>
										)}
									</div>
								)}

								{filteredOptions.length === 0 && <div className='px-3 py-2 opacity-50'>{noOptionLabel}</div>}

								{filteredOptions.map((opt, i) => {
									const hasBadge = !!opt?.[badgeProperty] || opt?.[badgeProperty] === 0;
									const isSelectedRow = multiSelect
										? isChecked(opt)
										: !!selectedSingle && getValue(selectedSingle) === getValue(opt);

									const isActiveRow = i === activeIndex;
									const iconSrc = typeof opt?.[iconProperty] === 'string' ? opt[iconProperty] : '';

									return (
										<div
											key={i}
											id={getItemId(i)}
											role='option'
											aria-selected={isSelectedRow}
											onClick={() => selectHandler(opt)}
											className={cn(
												'relative flex items-center gap-2 px-3 py-2 cursor-pointer border-b border-dashed border-divider/20 last:border-b-0',
												'transition-colors duration-200 ease-premium',
												isSelectedRow ? 'text-primary font-medium' : 'hover:bg-surface-tertiary',
												isActiveRow && !isSelectedRow && 'bg-surface-tertiary',
											)}
										>
											{multiSelect && <PrimaryCheckbox readOnly value={isChecked(opt)} />}

											{iconSrc && (
												// Option icon URL is data-driven (any host) → plain <img>; lazy-loaded.
												<img src={iconSrc} alt='' loading='lazy' decoding='async' className='w-4 h-4' />
											)}

											<span className='select-none'>{generateName(opt)}</span>

											{hasBadge && (
												<StatusBadge
													label={`${opt?.[badgeProperty] ?? ''}`}
													tone={badgeTone}
													variant={badgeVariant}
													size='sm'
												/>
											)}

											{onSuffix && (
												<div
													className='ms-auto h-full'
													onClick={(e) => e.stopPropagation()}
													onMouseDown={(e) => e.stopPropagation()}
												>
													{onSuffix?.(opt)}
												</div>
											)}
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

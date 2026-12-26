'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { LucideIcon } from 'lucide-react';
import { Search } from 'lucide-react';

import { Kbd, PrimaryInput, PrimaryModal } from '@/components/atom';
import { useListNavigation } from '@/hooks/use-list-navigation/use-list-navigation';
import { cn } from '@/lib/utils';

export type CommandMenuItem = {
	id: string;
	label: string;
	description?: string;
	group?: string;
	keywords?: string[];
	shortcut?: string[];
	Icon?: LucideIcon;
	disabled?: boolean;
	onSelect: () => void;
};

export type CommandMenuProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	items: CommandMenuItem[];
	title?: string;
	placeholder?: string;
	emptyText?: string;
	enableShortcut?: boolean;
};

export const CommandMenu: React.FC<CommandMenuProps> = ({
	open,
	onOpenChange,
	items,
	title = 'فرمان‌ها',
	placeholder = 'جستجوی فرمان…',
	emptyText = 'فرمانی پیدا نشد.',
	enableShortcut = true,
}) => {
	const [query, setQuery] = useState('');
	const modalCloseRef = useRef<(() => void) | null>(null);
	const closeMenu = useCallback(() => {
		if (modalCloseRef.current) modalCloseRef.current();
		else onOpenChange(false);
	}, [onOpenChange]);
	const normalizedQuery = query.trim().toLocaleLowerCase('fa');
	const filteredItems = useMemo(
		() =>
			items.filter((item) =>
				[item.label, item.description, ...(item.keywords ?? [])]
					.filter(Boolean)
					.some((text) => text?.toLocaleLowerCase('fa').includes(normalizedQuery)),
			),
		[items, normalizedQuery],
	);
	const disabledIndexes = useMemo(
		() => filteredItems.flatMap((item, index) => (item.disabled ? [index] : [])),
		[filteredItems],
	);

	const selectItem = (index: number) => {
		const item = filteredItems[index];
		if (!item || item.disabled) return;
		item.onSelect();
		closeMenu();
	};

	const navigation = useListNavigation({
		open,
		itemCount: filteredItems.length,
		disabledIndexes,
		onClose: closeMenu,
		onSelect: selectItem,
	});

	useEffect(() => {
		if (!enableShortcut) return;
		const shortcutHandler = (event: KeyboardEvent) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLocaleLowerCase() === 'k') {
				event.preventDefault();
				if (open) closeMenu();
				else onOpenChange(true);
			}
		};
		window.addEventListener('keydown', shortcutHandler);
		return () => window.removeEventListener('keydown', shortcutHandler);
	}, [closeMenu, enableShortcut, onOpenChange, open]);

	useEffect(() => {
		if (!open) setQuery('');
	}, [open]);

	if (!open) return null;

	return (
		<PrimaryModal
			header={title}
			hideCloseIcon
			size='sm'
			bodyProps={{ className: 'p-3' }}
			onClose={() => onOpenChange(false)}
			body={(close) => {
				modalCloseRef.current = close;
				return (
					<div className='space-y-3'>
						<PrimaryInput
							focus
							placeholder={placeholder}
							prefix={() => <Search aria-hidden='true' size={17} />}
							value={query}
							elProps={{
								'aria-activedescendant': navigation.activeDescendantId,
								'aria-controls': navigation.listId,
								'aria-expanded': true,
								'aria-label': placeholder,
								role: 'combobox',
								onKeyDown: navigation.keyDownHandler,
							}}
							onChange={(value) => {
								setQuery(value);
								navigation.setActiveIndex(-1);
							}}
						/>

						<div id={navigation.listId} className='max-h-80 space-y-1 overflow-y-auto' role='listbox'>
							{filteredItems.length === 0 ? (
								<p className='px-3 py-8 text-center text-sm text-text-tertiary'>{emptyText}</p>
							) : (
								filteredItems.map((item, index) => {
									const Icon = item.Icon;
									const showGroup = index === 0 || filteredItems[index - 1]?.group !== item.group;
									return (
										<div key={item.id}>
											{showGroup && item.group && (
												<p className='px-3 pb-1 pt-2 text-xs font-semibold text-text-tertiary'>{item.group}</p>
											)}
											<button
												aria-selected={navigation.activeIndex === index}
												className={cn(
													'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start transition-[background-color,color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45',
													navigation.activeIndex === index && 'bg-primary/10 text-primary',
													item.disabled && 'cursor-not-allowed opacity-45',
												)}
												disabled={item.disabled}
												id={navigation.getItemId(index)}
												role='option'
												type='button'
												onClick={() => selectItem(index)}
												onMouseEnter={() => navigation.setActiveIndex(index)}
											>
												{Icon && <Icon aria-hidden='true' className='size-5 shrink-0' strokeWidth={1.7} />}
												<span className='min-w-0 flex-1'>
													<span className='block truncate text-sm font-medium text-text-primary'>{item.label}</span>
													{item.description && (
														<span className='block truncate text-xs text-text-tertiary'>{item.description}</span>
													)}
												</span>
												{item.shortcut && <Kbd keys={item.shortcut} />}
											</button>
										</div>
									);
								})
							)}
						</div>
					</div>
				);
			}}
		/>
	);
};

'use client';

import { useEffect, useRef } from 'react';

import { Search, X } from 'lucide-react';

import { useDebouncedValue } from '@/hooks/use-debounced-value/use-debounced-value';

import { PrimaryInput, type PrimaryInputProps } from '../primary-input/primary-input';

// ─── Types ──────────────────────────────────────────────────────────────────

// Reuse every PrimaryInput prop; only the search-specific bits are added/overridden
// (prefix/suffix are owned by the search icon + clear button, onChange is simplified).
export type SearchInputProps = Omit<PrimaryInputProps, 'prefix' | 'suffix' | 'onChange'> & {
	value: string;
	onChange: (value: string) => void;
	onSearch?: (value: string) => void;
	onClear?: () => void;
	debounce?: number;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const SearchInput: React.FC<SearchInputProps> = ({
	value,
	onChange,
	onSearch,
	onClear,
	debounce = 300,
	placeholder = 'جستجو…',
	disabled = false,
	...rest
}) => {
	// ─── Refs ─────────────────────────────────────────────────────────────────

	const onSearchRef = useRef(onSearch);
	onSearchRef.current = onSearch;

	const { debounced } = useDebouncedValue(value, debounce);

	// Seeded with the initial term so the first render does not count as a change and search for it.
	const lastSearchedRef = useRef(debounced);

	// ─── Effects ──────────────────────────────────────────────────────────────

	useEffect(() => {
		if (lastSearchedRef.current === debounced) return;

		lastSearchedRef.current = debounced;
		onSearchRef.current?.(debounced);
	}, [debounced]);

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const clearHandler = () => {
		if (disabled) return;
		onChange('');
		onClear?.();
		// Clearing searches immediately; marking it searched first keeps the debounced empty term that
		// arrives a moment later from firing the same search a second time.
		lastSearchedRef.current = '';
		onSearchRef.current?.('');
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<PrimaryInput
			{...rest}
			value={value}
			onChange={(next) => onChange(next)}
			placeholder={placeholder}
			disabled={disabled}
			prefix={() => <Search size={16} className='shrink-0 text-text-tertiary' strokeWidth={2} />}
			suffix={
				value
					? () => (
							<button
								type='button'
								onClick={clearHandler}
								title='پاک کردن'
								aria-label='پاک کردن'
								className='shrink-0 cursor-pointer rounded-md text-text-tertiary transition-colors hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/30'
							>
								<X size={15} />
							</button>
						)
					: undefined
			}
		/>
	);
};

import { useCallback, useMemo, useRef, useState } from 'react';

// ─── Types ────────────────────────────────────

type Updater<T> = Partial<T> | ((prev: T) => Partial<T>);

interface UseObjectStateReturn<T extends object> {
	initialValues: T;
	values: T;
	set: (updater: Updater<T>) => void;
	setField: <K extends keyof T>(key: K, value: T[K]) => void;
	reset: () => void;
	resetField: <K extends keyof T>(key: K) => void;
	dispatch: React.Dispatch<React.SetStateAction<T>>;
	isDirty: boolean;
	dirtyFields: (keyof T)[];
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

function useObjectState<T extends object>(initialValues: T): UseObjectStateReturn<T> {
	// Captured once on purpose: `reset` means "back to how the form opened", so a re-render that hands
	// in a freshly-built `initialValues` literal must not silently move the baseline out from under it.
	const initialRef = useRef<T>(initialValues);
	const [values, dispatch] = useState<T>(initialValues);

	const set = useCallback((updater: Updater<T>) => {
		dispatch((prev) => ({
			...prev,
			...(typeof updater === 'function' ? updater(prev) : updater),
		}));
	}, []);

	const setField = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
		dispatch((prev) => ({ ...prev, [key]: value }));
	}, []);

	const reset = useCallback(() => {
		dispatch(initialRef.current);
	}, []);

	const resetField = useCallback(<K extends keyof T>(key: K) => {
		dispatch((prev) => ({ ...prev, [key]: initialRef.current[key] }));
	}, []);

	// One definition of "dirty" for both outputs. Identity, not a serialized compare: a form field can
	// hold a `File` or a `Date`, and `JSON.stringify` reports two different uploads as equal.
	const dirtyFields = useMemo<(keyof T)[]>(() => {
		const initial = initialRef.current;
		const keys = new Set<keyof T>([...Object.keys(values), ...Object.keys(initial)] as (keyof T)[]);

		return [...keys].filter((key) => !Object.is(values[key], initial[key]));
	}, [values]);

	const isDirty = dirtyFields.length > 0;

	return {
		initialValues: initialRef.current,
		values,
		set,
		setField,
		reset,
		resetField,
		dispatch,
		isDirty,
		dirtyFields,
	};
}

export type { Updater, UseObjectStateReturn };
export { useObjectState };

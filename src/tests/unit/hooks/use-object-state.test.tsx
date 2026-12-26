// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useObjectState } from '@/hooks';

describe('useObjectState', () => {
	it('reports the same fields through isDirty and dirtyFields', () => {
		const { result } = renderHook(() => useObjectState({ name: '', status: 'ACTIVE' }));

		expect(result.current.isDirty).toBe(false);
		expect(result.current.dirtyFields).toEqual([]);

		act(() => result.current.setField('name', 'ali'));

		expect(result.current.isDirty).toBe(true);
		expect(result.current.dirtyFields).toEqual(['name']);

		act(() => result.current.resetField('name'));

		expect(result.current.isDirty).toBe(false);
		expect(result.current.dirtyFields).toEqual([]);
	});

	// The serialized compare this replaced gave two different uploads the same JSON form (`{}`), so a
	// swapped file left the form looking pristine.
	it('sees a swapped File as dirty', () => {
		const first = new File(['a'], 'first.txt');
		const second = new File(['b'], 'second.txt');

		const { result } = renderHook(() => useObjectState<{ upload: File }>({ upload: first }));

		act(() => result.current.setField('upload', second));

		expect(result.current.isDirty).toBe(true);
		expect(result.current.dirtyFields).toEqual(['upload']);
	});

	// `reset` means "back to how the form opened", so a re-render that rebuilds the initial literal must
	// not move the baseline.
	it('resets to the mount values even after initialValues changes identity', () => {
		const { result, rerender } = renderHook(({ initial }) => useObjectState(initial), {
			initialProps: { initial: { name: 'first' } },
		});

		act(() => result.current.setField('name', 'edited'));
		rerender({ initial: { name: 'second' } });
		act(() => result.current.reset());

		expect(result.current.values.name).toBe('first');
		expect(result.current.isDirty).toBe(false);
	});
});

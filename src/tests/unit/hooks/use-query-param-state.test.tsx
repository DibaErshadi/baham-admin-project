// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useQueryParamState } from '@/hooks';

const replace = vi.fn();
const router = { push: vi.fn(), replace, back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };

let currentSearch = '';

vi.mock('next/navigation', () => ({
	useRouter: () => router,
	usePathname: () => '/example',
	useSearchParams: () => new URLSearchParams(currentSearch),
}));

const DEFAULTS = { search: null as string | null, from: 1, size: 20 };

describe('useQueryParamState', () => {
	beforeEach(() => {
		replace.mockClear();
		currentSearch = '';
	});

	it('falls back to the defaults when the URL says nothing', () => {
		const { result } = renderHook(() => useQueryParamState(DEFAULTS));

		expect(result.current.values).toEqual({ search: null, from: 1, size: 20 });
	});

	// The value type is read off the default, so a numeric param comes back a number rather than the
	// string the URL actually holds.
	it('parses each param to the type of its default', () => {
		currentSearch = 'search=ali&from=3';
		const { result } = renderHook(() => useQueryParamState(DEFAULTS));

		expect(result.current.values).toEqual({ search: 'ali', from: 3, size: 20 });
	});

	it('falls back rather than yielding NaN for a hand-edited numeric param', () => {
		currentSearch = 'from=abc';
		const { result } = renderHook(() => useQueryParamState(DEFAULTS));

		expect(result.current.values.from).toBe(1);
	});

	// A value at its default carries no information, so it is dropped from the URL instead of written.
	it('writes only the params that differ from their default', () => {
		currentSearch = 'search=ali&from=3';
		const { result } = renderHook(() => useQueryParamState(DEFAULTS));

		act(() => result.current.set({ from: 1 }));

		expect(replace).toHaveBeenCalledExactlyOnceWith('/example?search=ali', { scroll: undefined });
	});

	it('reset drops every key it owns', () => {
		currentSearch = 'search=ali&from=3&other=keep';
		const { result } = renderHook(() => useQueryParamState(DEFAULTS));

		act(() => result.current.reset());

		expect(replace).toHaveBeenCalledExactlyOnceWith('/example?other=keep', { scroll: undefined });
	});
});

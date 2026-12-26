// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useRoutes } from '@/hooks';

const push = vi.fn();
const replace = vi.fn();
const router = { push, replace, back: vi.fn(), forward: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() };

let currentSearch = '';

vi.mock('next/navigation', () => ({
	useRouter: () => router,
	usePathname: () => '/example',
	useSearchParams: () => new URLSearchParams(currentSearch),
}));

describe('useRoutes', () => {
	beforeEach(() => {
		push.mockClear();
		replace.mockClear();
		currentSearch = 'search=ali&from=1';
	});

	// The previous shape spread the router, which detached its methods and handed every consumer a
	// fresh object each render.
	it('returns the router instance itself, with a stable identity across renders', () => {
		const { result, rerender } = renderHook(() => useRoutes());
		const first = result.current;

		rerender();

		expect(result.current.router).toBe(router);
		expect(result.current).toBe(first);
		expect(result.current.insertQuery).toBe(first.insertQuery);
	});

	it('merges into the existing query string', () => {
		const { result } = renderHook(() => useRoutes());

		act(() => result.current.insertQuery({ from: 3 }));

		expect(push).toHaveBeenCalledExactlyOnceWith('/example?search=ali&from=3', { scroll: undefined });
	});

	it('removes keys and keeps the rest', () => {
		const { result } = renderHook(() => useRoutes());

		act(() => result.current.removeQuery(['search']));

		expect(push).toHaveBeenCalledExactlyOnceWith('/example?from=1', { scroll: undefined });
	});

	// A set and a drop in the same change has to be one navigation, not two.
	it('sets and drops in a single navigation, and can replace instead of push', () => {
		const { result } = renderHook(() => useRoutes());

		act(() => result.current.updateQuery({ from: 2, search: null }, { replace: true }));

		expect(push).not.toHaveBeenCalled();
		expect(replace).toHaveBeenCalledExactlyOnceWith('/example?from=2', { scroll: undefined });
	});

	it('drops the trailing separator when nothing is left in the query', () => {
		currentSearch = 'search=ali';
		const { result } = renderHook(() => useRoutes());

		act(() => result.current.removeQuery(['search']));

		expect(push).toHaveBeenCalledExactlyOnceWith('/example', { scroll: undefined });
	});
});

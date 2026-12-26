// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useAuthGuard } from '@/hooks';

const replace = vi.fn();

const makeRouter = () => ({
	replace,
	push: vi.fn(),
	back: vi.fn(),
	forward: vi.fn(),
	refresh: vi.fn(),
	prefetch: vi.fn(),
});

let router = makeRouter();
let pathname = '/example';

vi.mock('next/navigation', () => ({
	useRouter: () => router,
	usePathname: () => pathname,
}));

describe('useAuthGuard', () => {
	beforeEach(() => {
		replace.mockClear();
		router = makeRouter();
		pathname = '/example';
	});

	it('sends a signed-out visitor off a protected page, once', () => {
		const { rerender } = renderHook(() => useAuthGuard({ userLoginInfo: null, mode: 'protected' }));

		rerender();
		rerender();

		expect(replace).toHaveBeenCalledExactlyOnceWith('/login');
	});

	/**
	 * The sign-out white screen. `router.replace` mutates App Router state, so Next hands back a new
	 * router object; with that identity in the effect's dependency list the guard re-fired on every
	 * render it caused, and each `replace` restarted the RSC request the previous one was waiting on —
	 * roughly a thousand redirects a second, none of which ever committed.
	 */
	it('does not re-fire when the router object identity changes', () => {
		const { rerender } = renderHook(() => useAuthGuard({ userLoginInfo: null, mode: 'protected' }));

		expect(replace).toHaveBeenCalledTimes(1);

		router = makeRouter();
		rerender();
		router = makeRouter();
		rerender();

		expect(replace).toHaveBeenCalledTimes(1);
	});

	// A guard still mounted under the new route must not restart the navigation that is unmounting it.
	it('does not redirect when already on the destination', () => {
		pathname = '/login';

		const { result } = renderHook(() => useAuthGuard({ userLoginInfo: null, mode: 'protected' }));

		expect(replace).not.toHaveBeenCalled();
		// Still "checking", so the consumer keeps rendering nothing rather than flashing a page the
		// visitor is not allowed on.
		expect(result.current.isChecking).toBe(true);
	});

	it('sends a signed-in visitor off a guest page', () => {
		const { rerender } = renderHook(() => useAuthGuard({ userLoginInfo: { id: 1 }, mode: 'guest' }));

		rerender();

		expect(replace).toHaveBeenCalledExactlyOnceWith('/');
	});

	it('honours redirectTo over the mode default', () => {
		renderHook(() => useAuthGuard({ userLoginInfo: null, mode: 'protected', redirectTo: '/welcome' }));

		expect(replace).toHaveBeenCalledExactlyOnceWith('/welcome');
	});

	// `undefined` = the session has not resolved yet; redirecting here would bounce a signed-in user
	// out during bootstrap.
	it('waits while the session is unresolved', () => {
		const { result, rerender } = renderHook(({ user }) => useAuthGuard({ userLoginInfo: user, mode: 'protected' }), {
			initialProps: { user: undefined as { id: number } | null | undefined },
		});

		expect(result.current.isChecking).toBe(true);
		expect(replace).not.toHaveBeenCalled();

		rerender({ user: { id: 1 } });

		expect(result.current.isChecking).toBe(false);
		expect(result.current.isAuthenticated).toBe(true);
		expect(replace).not.toHaveBeenCalled();
	});

	// A session that comes back before unmount must clear the flag, or the consumer's loader sticks.
	it('drops the redirecting flag when auth state reverts', () => {
		const { result, rerender } = renderHook(({ user }) => useAuthGuard({ userLoginInfo: user, mode: 'protected' }), {
			initialProps: { user: null as { id: number } | null },
		});

		expect(result.current.isChecking).toBe(true);

		rerender({ user: { id: 1 } });

		expect(result.current.isChecking).toBe(false);
	});
});

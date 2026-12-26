'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import * as paths from '@/lib/paths';

// ─── Types ──────────────────────────────────────────────────────────────────

type AuthGuardMode = 'protected' | 'guest';

interface UseAuthGuardOptions<T> {
	userLoginInfo: T | null | undefined;
	mode: AuthGuardMode;
	redirectTo?: string;
}

interface UseAuthGuardReturn {
	isChecking: boolean;
	isAuthenticated: boolean;
}

// ─── Defaults ─────────────────────────────────────────────────────────────────

const DEFAULT_REDIRECT: Record<AuthGuardMode, string> = {
	protected: paths.login(),
	guest: paths.home(),
};

// ─── Hook ─────────────────────────────────────────────────────────────────────

function useAuthGuard<T>({ userLoginInfo, mode, redirectTo }: UseAuthGuardOptions<T>): UseAuthGuardReturn {
	const router = useRouter();
	const pathname = usePathname();

	const [isRedirecting, setIsRedirecting] = useState(false);

	const isChecking = userLoginInfo === undefined;
	const isAuthenticated = !!userLoginInfo;

	const shouldRedirect = !isChecking && (mode === 'protected' ? !isAuthenticated : isAuthenticated);
	const target = redirectTo ?? DEFAULT_REDIRECT[mode];

	// Read through a ref, never as a dependency: `router.replace` mutates App Router state, so Next
	// hands back a *new* router object afterwards. Depending on that identity re-armed this effect with
	// every redirect it caused, and each new `replace` cancelled the RSC request the previous one was
	// waiting on — so the navigation never committed and the consumer stayed on its `return null`
	// branch. That is the white screen on sign-out; it fired ~1000 redirects a second.
	const routerRef = useRef(router);
	routerRef.current = router;

	useEffect(() => {
		if (!shouldRedirect) {
			// Auth state reverted before unmount — drop the redirecting flag so the consumer's
			// PageLoader doesn't get stuck.
			setIsRedirecting(false);
			return;
		}

		setIsRedirecting(true);

		// Already on the destination: the navigation is committing (or a stale guard is still mounted
		// under the new route), and another `replace` would only restart it.
		if (pathname === target) return;

		// Guard redirects use `replace` (not `push`) so Back doesn't return to a page the user
		// isn't allowed on (a guest page when authed, or a protected page when not).
		routerRef.current.replace(target);
	}, [shouldRedirect, target, pathname]);

	return { isChecking: isChecking || isRedirecting, isAuthenticated };
}

export type { AuthGuardMode, UseAuthGuardOptions, UseAuthGuardReturn };
export { useAuthGuard };

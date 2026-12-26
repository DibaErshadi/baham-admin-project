'use client';

import { useCallback, useMemo } from 'react';

import * as universal_account from '@/zustand/universal/account';

// ─── Types ──────────────────────────────────────────────────────────────────

interface UseAccessReturn {
	/** `true` once the permission list has actually been resolved for the signed-in user. */
	isResolved: boolean;
	/** `undefined`/empty code = ungated. */
	can: (code?: string) => boolean;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Reads the backend permission codes of the signed-in user for UI gating.
 *
 * This gate is UX only — the backend is the authority on every call, so a stale `true` costs a 403
 * toast, not access. That is why an unresolved list grants: hiding legitimate nav on a cold render
 * is the worse failure. In practice the window is empty anyway, because the protected route layout
 * seeds the profile server-side.
 */
function useAccess(): UseAccessReturn {
	const accesses = universal_account.useStore((s) => s.userLoginInfo?.accesses);

	// A Set, because the sidebar re-checks every route on every render against a list that can run
	// to hundreds of codes. `'*'` grants wildcard access when a super-admin role emits it.
	const granted = useMemo(() => new Set(accesses ?? []), [accesses]);

	const can = useCallback(
		(code?: string) => !code || !accesses || granted.has('*') || granted.has(code),
		[accesses, granted],
	);

	return { isResolved: !!accesses, can };
}

export type { UseAccessReturn };
export { useAccess };

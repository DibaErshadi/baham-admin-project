import type { API } from '@/services';
import { API as Api, adapters } from '@/services';

import type { CreateStoreApi } from '../../create-store';
import type { InitState } from './index';

export const createActions = (api: CreateStoreApi<InitState>) => {
	const { changeScope } = api;

	// A signed-out browser must not keep the previous user's responses in the SW runtime cache.
	const clearRuntimeCaches = () => {
		if (typeof window === 'undefined' || !('caches' in window)) return;
		void window.caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key.startsWith('runtime-')).map((key) => window.caches.delete(key))),
			)
			.catch(() => undefined);
		navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_RUNTIME_CACHES' });
	};

	const clearSessionState = () => {
		changeScope.state({ userLoginInfo: null });
		adapters.getQueryClient().clear();
		clearRuntimeCaches();
	};

	// The session token lives only in an httpOnly cookie set by the BFF (`/api/bff/*`); it is never
	// in client JS / localStorage. The client keeps just the non-sensitive profile for role/UI checks.
	const login = (parameters: { data: API.Auth.Type.LoginDTO }) => {
		const profile = parameters?.data;
		if (!profile) return;
		clearSessionState();
		changeScope.state({ userLoginInfo: profile });
	};

	// Awaited, and the server call goes **first**: the sealed cookie is what `app/(sign)/layout.tsx`
	// reads, so a navigation that overtakes this request finds a still-valid session and bounces
	// straight back to `/`. Clearing the client store first had the same effect from the other side —
	// `useAuthGuard` fired its redirect while the cookie was still live. Still best-effort upstream:
	// the BFF drops the local cookie in a `finally`, so a backend failure does not strand the session.
	const logout = async () => {
		await Api.Auth.Endpoint.logout.request().catch(() => undefined);
		clearSessionState();
	};

	// Resolve the session from the httpOnly cookie via the BFF (`/api/bff/session/me`) → profile or null.
	const checkAndSetUserLoginInfo = async () => {
		try {
			const res = await Api.Auth.Endpoint.me.request();
			if (res) changeScope.state({ userLoginInfo: res });
			else clearSessionState();
		} catch {
			// A transport failure is not proof of logout, so the last resolved profile is kept.
			// But an unresolved bootstrap must never leave `undefined` in place: `useAuthGuard`
			// reads that as "still checking" and a protected page would show its loader forever.
			if (api.get().userLoginInfo === undefined) changeScope.state({ userLoginInfo: null });
		}
	};

	return { login, logout, clearSessionState, checkAndSetUserLoginInfo };
};

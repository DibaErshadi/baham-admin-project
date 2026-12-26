'use client';

import { useLayoutEffect } from 'react';

import type { API } from '@/services';
import * as universal_account from '@/zustand/universal/account';

export type AccountSeedProps = {
	initialProfile: API.Auth.Type.LoginDTO | null;
};

/**
 * Reconciles `universal_account` with the server-resolved session from a route-group layout.
 * Runs before paint without mutating the module-singleton store during SSR — writing the store at
 * render time on the server would leak one request's profile into the next. The client
 * `checkAndSetUserLoginInfo()` in `LayoutProvider` still revalidates the cookie-backed profile.
 */
export const AccountSeed: React.FC<AccountSeedProps> = ({ initialProfile }) => {
	useLayoutEffect(() => {
		const currentProfile = universal_account.getState().userLoginInfo;
		if (initialProfile) universal_account.changeScope.state({ userLoginInfo: initialProfile });
		else if (currentProfile !== null) universal_account.actions.clearSessionState();
	}, [initialProfile]);

	return null;
};

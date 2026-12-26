import { afterEach, describe, expect, it, vi } from 'vitest';

import { API, adapters } from '@/services';
import * as universal_account from '@/zustand/universal/account';

import { makeLoginInfo } from '../../helpers/factories';

describe('universal_account store', () => {
	afterEach(() => {
		universal_account.reset();
		vi.restoreAllMocks();
	});

	it('stores the profile handed to login', () => {
		const info = makeLoginInfo();

		universal_account.actions.login({ data: info });

		expect(universal_account.getState().userLoginInfo).toEqual(info);
	});

	// The whole point of the BFF: the credential stays in the httpOnly cookie, and nothing that
	// reaches client state may carry it. A profile that arrives with a token must not keep one.
	it('never holds a token in client state', () => {
		universal_account.actions.login({ data: makeLoginInfo() });

		expect(universal_account.getState().userLoginInfo).not.toHaveProperty('token');
	});

	it('resolves the session from the BFF', async () => {
		const info = makeLoginInfo();
		vi.spyOn(API.Auth.Endpoint.me, 'request').mockResolvedValue(info);

		await universal_account.actions.checkAndSetUserLoginInfo();

		expect(universal_account.getState().userLoginInfo).toEqual(info);
	});

	it('clears the profile and the query cache when the session read answers null', async () => {
		const queryClient = adapters.getQueryClient();
		const clear = vi.spyOn(queryClient, 'clear');
		vi.spyOn(adapters, 'getQueryClient').mockReturnValue(queryClient);
		universal_account.changeScope.state({ userLoginInfo: makeLoginInfo() });
		vi.spyOn(API.Auth.Endpoint.me, 'request').mockResolvedValue(null);

		await universal_account.actions.checkAndSetUserLoginInfo();

		expect(universal_account.getState().userLoginInfo).toBeNull();
		expect(clear).toHaveBeenCalledTimes(1);
	});

	// A transport hiccup is not proof of logout — signing the user out on a dropped request would
	// make a flaky network indistinguishable from an expired session.
	it('preserves the resolved profile when the session read fails in transport', async () => {
		const info = makeLoginInfo();
		universal_account.changeScope.state({ userLoginInfo: info });
		vi.spyOn(API.Auth.Endpoint.me, 'request').mockRejectedValue(new Error('network down'));

		await universal_account.actions.checkAndSetUserLoginInfo();

		expect(universal_account.getState().userLoginInfo).toEqual(info);
	});

	/**
	 * `undefined` means "still checking" to `useAuthGuard`. If a failed bootstrap left it there, a
	 * protected page would sit on its loader forever instead of routing to sign-in.
	 */
	it('resolves an unbootstrapped session to null rather than leaving it undefined', async () => {
		vi.spyOn(API.Auth.Endpoint.me, 'request').mockRejectedValue(new Error('network down'));

		await universal_account.actions.checkAndSetUserLoginInfo();

		expect(universal_account.getState().userLoginInfo).toBeNull();
	});
});

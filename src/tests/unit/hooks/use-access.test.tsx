// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useAccess } from '@/hooks';
import { makeLoginInfo } from '@/tests/helpers/factories';
import * as universal_account from '@/zustand/universal/account';

describe('useAccess', () => {
	beforeEach(() => {
		universal_account.reset();
	});

	it('fails open when accesses list is unresolved', () => {
		const { result } = renderHook(() => useAccess());

		expect(result.current.isResolved).toBe(false);
		expect(result.current.can('ANY_PERMISSION')).toBe(true);
		expect(result.current.can()).toBe(true);
	});

	it('checks granted codes strictly once accesses are resolved', () => {
		act(() => {
			universal_account.changeScope.state({
				userLoginInfo: makeLoginInfo({ accesses: ['BAHAM_EVENT_LIST'] }),
			});
		});

		const { result } = renderHook(() => useAccess());

		expect(result.current.isResolved).toBe(true);
		expect(result.current.can('BAHAM_EVENT_LIST')).toBe(true);
		expect(result.current.can('BAHAM_EVENT_DELETE')).toBe(false);
		expect(result.current.can()).toBe(true);
	});

	it('grants every code when wildcard access is present', () => {
		act(() => {
			universal_account.changeScope.state({
				userLoginInfo: makeLoginInfo({ accesses: ['*'] }),
			});
		});

		const { result } = renderHook(() => useAccess());
		expect(result.current.can('ANY_NEW_MODULE')).toBe(true);
	});
});

import type { SessionIdentity } from '@/app/api/_lib/session';
import type { API } from '@/services';

/** Typed test-data builders. Override only the fields a test cares about. */

export const makeLoginInfo = (over: Partial<API.Auth.Type.LoginDTO> = {}): API.Auth.Type.LoginDTO => ({
	userId: '11111111-1111-4111-8111-111111111111',
	username: 'admin',
	firstName: 'ادمین',
	lastName: null,
	roleName: 'مدیر کل',
	...over,
});

/** The narrow half of the profile — the only part the session cookie is allowed to carry. */
export const makeSessionIdentity = (over: Partial<SessionIdentity> = {}): SessionIdentity => ({
	userId: '11111111-1111-4111-8111-111111111111',
	username: 'admin',
	firstName: 'ادمین',
	lastName: null,
	roleName: 'مدیر کل',
	...over,
});

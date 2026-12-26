/**
 * The backend auth paths the BFF route special-cases (`src/app/api/_lib/auth.ts`).
 *
 * Declared once and shared by **both** sides of the `/api/bff` boundary on purpose. When the two
 * sides hold their own copies, changing one and not the other has no visible failure mode: the call
 * simply falls through to the generic proxy branch, so the backend token is returned to client JS
 * instead of being sealed into the httpOnly cookie.
 *
 * Dependency-free by design — the server route imports this file directly (never the `@/services`
 * barrel), so pinning the contract does not pull the client transport into the route's module graph.
 *
 * **Baham panel auth contracts (`frontend-doc/`):**
 * - Console (default here): login `api/v1/console/auth/login`, verifyOtp `api/v1/console/auth/verify-otp`,
 *   logout `api/v1/console/account/logout`, info `api/v1/console/account/info`
 * - Customer panel: login/requestOtp `api/v1/customer/auth/request-otp`, verifyOtp `api/v1/customer/auth/verify-otp`,
 *   logout `api/v1/customer/profile/logout`, info `api/v1/customer/profile/get`
 * - Host panel: login/requestOtp `api/v1/host/auth/request-otp`, verifyOtp `api/v1/host/auth/verify-otp`,
 *   logout `api/v1/host/account/logout`, info `api/v1/host/account/info`
 */
export const AUTH_PATH = {
	login: 'api/v1/console/auth/login',
	logout: 'api/v1/console/account/logout',
	/** Internal BFF path: answered from the sealed cookie, never forwarded upstream. */
	me: 'session/me',
	verifyOtp: 'api/v1/console/auth/verify-otp',
} as const;

/**
 * Live profile read — the login payload without the token, used to rebuild volatile fields the
 * session cookie deliberately does not store (`accesses`, `cityIds`, `eventIds`, …) on every
 * session read. Deliberately **not** part of `AUTH_PATH`: only `_lib/session.ts` calls it server-side.
 *
 * Leave empty to disable live profile hydration if a panel does not need it.
 */
export const AUTH_INFO_PATH = 'api/v1/console/account/info';

import type { NextRequest } from 'next/server';

import { AUTH_PATH, handleLogin, handleLogout, handleOtpVerification, handleSessionProfile } from '../../_lib/auth';
import { errorResponse, proxyRequest } from '../../_lib/proxy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type SpecialRoute = {
	method: 'GET' | 'POST';
	handle: (request: NextRequest, path: string) => Promise<Response>;
};

// Keys are normalized to lowercase so case-insensitive backends cannot bypass session handlers.
const SPECIAL_ROUTES: ReadonlyMap<string, SpecialRoute> = new Map([
	[AUTH_PATH.login.toLowerCase(), { method: 'POST', handle: handleLogin }],
	[AUTH_PATH.verifyOtp.toLowerCase(), { method: 'POST', handle: handleOtpVerification }],
	[AUTH_PATH.logout.toLowerCase(), { method: 'POST', handle: handleLogout }],
	[AUTH_PATH.me.toLowerCase(), { method: 'GET', handle: handleSessionProfile }],
]);

// Fail-closed: every AUTH_PATH entry must have a matching SPECIAL_ROUTES row at module load.
const unguardedAuthPaths = Object.entries(AUTH_PATH).filter(([, path]) => !SPECIAL_ROUTES.has(path.toLowerCase()));
if (unguardedAuthPaths.length) {
	throw new Error(
		`[BFF] AUTH_PATH entries with no SPECIAL_ROUTES row: ${unguardedAuthPaths
			.map(([key, path]) => `${key} (${path})`)
			.join(', ')}. Add the row or drop the path from AUTH_PATH.`,
	);
}

// Reject dot segments, slashes, query/fragment injection, and control chars before route matching
// so crafted URLs (e.g. `/api/bff/v1/auth/%2e/login`) can never bypass SPECIAL_ROUTES.
const hasControlChar = (value: string): boolean => {
	for (let i = 0; i < value.length; i += 1) {
		const code = value.charCodeAt(i);
		if (code <= 0x1f || code === 0x7f) return true;
	}
	return false;
};

const isUnsafeSegment = (segment: string): boolean =>
	!segment || segment === '.' || segment === '..' || /[?#/\\]/.test(segment) || hasControlChar(segment);

const finalizeResponse = (response: Response): Response => {
	response.headers.set('Cache-Control', 'private, no-store, max-age=0');
	response.headers.set('Expires', '0');
	return response;
};

const route = async (request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) => {
	let response: Response;

	try {
		const { path } = await ctx.params;
		if (!path.length || path.some(isUnsafeSegment)) {
			return finalizeResponse(errorResponse('invalidPath'));
		}

		const joinedPath = path.join('/');
		const specialRoute = SPECIAL_ROUTES.get(joinedPath.toLowerCase());

		if (!specialRoute) response = await proxyRequest(request, joinedPath);
		else if (request.method !== specialRoute.method) {
			response = errorResponse('methodNotAllowed', { Allow: specialRoute.method });
		} else response = await specialRoute.handle(request, joinedPath);
	} catch (error) {
		console.error(`[BFF] ${request.method} ${new URL(request.url).pathname} failed:`, error);
		response = errorResponse('internalError');
	}

	return finalizeResponse(response);
};

export { route as DELETE, route as GET, route as HEAD, route as OPTIONS, route as PATCH, route as POST, route as PUT };

import { type NextRequest, NextResponse } from 'next/server';

import { SESSION_COOKIE } from '@/app/api/_lib/config';
import * as paths from '@/lib/paths';

/**
 * Cheap route prefilter (Next 16 renamed `middleware` to `proxy`).
 *
 * It only checks whether a session cookie is *present*; validity is the server layouts' job, since
 * they can unseal the cookie and the proxy runtime deliberately cannot. Keeping the two apart means
 * an expired-but-present cookie still reaches the layout, which clears it and redirects properly
 * instead of bouncing the user with no cleanup.
 *
 * **Adapting the starter:** the matcher below covers every page route; list the ones that should
 * stay reachable signed-out in `PUBLIC_PATHS`.
 */
const PUBLIC_PATHS = [paths.login()];

const isPublic = (pathname: string): boolean =>
	PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));

export function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;
	if (isPublic(pathname)) return NextResponse.next();

	if (!request.cookies.has(SESSION_COOKIE)) {
		const url = request.nextUrl.clone();
		url.pathname = paths.login();
		return NextResponse.redirect(url);
	}

	return NextResponse.next();
}

export const config = {
	// Everything except the BFF itself, Next's build output, and the public PWA artifacts.
	matcher: ['/((?!api/|_next/static|_next/image|icons/|favicon.ico|manifest.webmanifest|sw.js|offline.html).*)'],
};

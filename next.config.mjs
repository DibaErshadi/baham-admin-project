/** @type {import('next').NextConfig} */

const isProd = process.env.NODE_ENV === 'production';

// Applied to every path. CSP/HSTS are deliberately absent — they need a verified HTTPS
// deployment and a per-project source allowlist, so enabling them here would be guesswork.
const securityHeaders = [
	{ key: 'X-Content-Type-Options', value: 'nosniff' },
	{ key: 'X-Frame-Options', value: 'DENY' },
	{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
	{ key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
	{ key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
	{ key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
	{ key: 'X-DNS-Prefetch-Control', value: 'off' },
];

const nextConfig = {
	// Node server runtime, not static export: the BFF routes and `src/proxy.ts` need a server.
	output: 'standalone',
	reactStrictMode: false,
	poweredByHeader: false,
	compiler: {
		// Production strips console output but keeps `console.error` so real failures stay reportable.
		removeConsole: isProd ? { exclude: ['error'] } : false,
	},
	async headers() {
		return [{ source: '/:path*', headers: securityHeaders }];
	},
};

export default nextConfig;

// Import the leaf directly (it is a `'use client'` module) instead of the atom barrel, which
// would pull other client components into this Server Component and break the build.
import { PageLoader } from '@/components/atom/statuses/page-loader/page-loader';

// Streamed fallback while a protected route segment resolves (server → client handoff).
const Loading = () => {
	return <PageLoader />;
};

export default Loading;

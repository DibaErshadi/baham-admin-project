import { redirect } from 'next/navigation';

import { DashboardTemplate } from '@/components/template';
import * as paths from '@/lib/paths';

import { AccountSeed } from '../account-seed';
import { readSession, resolveProfile } from '../api/_lib/session';

type NextLayoutProps = {
	children: React.ReactNode;
};

// Server component: resolve the session from the httpOnly cookie here and seed the client account
// store, so protected pages render without the `/api/bff/session/me` loader flash. Reading the
// cookie makes this subtree dynamic; keeping it out of the root layout is what lets public routes
// stay static.
const NextLayout = async ({ children }: NextLayoutProps) => {
	const session = await readSession();
	if (!session) redirect(paths.login());

	return (
		<>
			<AccountSeed initialProfile={await resolveProfile(session)} />
			<DashboardTemplate>{children}</DashboardTemplate>
		</>
	);
};

export default NextLayout;

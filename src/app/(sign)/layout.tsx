import { redirect } from 'next/navigation';

import { SignTemplate } from '@/components/template';
import * as paths from '@/lib/paths';

import { AccountSeed } from '../account-seed';
import { readSession } from '../api/_lib/session';

type NextLayoutProps = {
	children: React.ReactNode;
};

// Server component: a valid sealed session means the visitor is already signed in, so the sign
// routes bounce them out here rather than after a client round-trip. Seeding `null` also clears
// stale client auth left over from a previous session.
const NextLayout = async ({ children }: NextLayoutProps) => {
	const session = await readSession();
	if (session) redirect(paths.home());

	return (
		<>
			<AccountSeed initialProfile={null} />
			<SignTemplate>{children}</SignTemplate>
		</>
	);
};

export default NextLayout;

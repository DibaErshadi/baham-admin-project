'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { DoorOpen, LogOut, Undo2 } from 'lucide-react';

import { PrimaryButton, PrimaryCard, PrimaryModal, PureForm } from '@/components/atom';
import * as paths from '@/lib/paths';
import * as template_dashboard from '@/zustand/template/dashboard';
import * as universal_account from '@/zustand/universal/account';

export type LogoutModalProps = {
	boxProps?: React.ComponentProps<'div'>;
};

export const LogoutModal: React.FC<LogoutModalProps> = ({ boxProps }) => {
	const router = useRouter();

	const [loading, setLoading] = useState(false);

	// ─── Handlers ─────────────────────────────────────────────────
	const onClose = () => {
		template_dashboard.changeScope.state({ showLogoutModal: false });
	};

	// Sign-out navigates explicitly, mirroring the sign-in path in `.claude/rules/routing.md`:
	// `replace` so Back cannot return to the signed-in page, `refresh` so the protected server layout
	// re-runs against the cleared cookie instead of the RSC payload cached from the live session.
	// Leaving this to `useAuthGuard` alone is what the rule warns against — it is a UX fallback.
	const logoutHandler = async () => {
		if (loading) return;

		setLoading(true);
		await universal_account.actions.logout();
		onClose();

		router.replace(paths.login());
		router.refresh();
	};

	return (
		<PrimaryModal
			boxProps={boxProps}
			header='خروج از حساب کاربری'
			onClose={onClose}
			onCloseDisabled={loading}
			body={() => (
				<PrimaryCard>
					<PureForm boxProps={{ className: 'flex flex-col items-center gap-4 px-4 py-6 text-center' }}>
						<span className='flex h-14 w-14 items-center justify-center rounded-full border border-danger/25 bg-danger/10 text-danger'>
							<LogOut size={24} strokeWidth={1.7} />
						</span>
						<p className='text-sm text-text-secondary'>آیا از خروج و پایان نشست حساب خود اطمینان دارید؟</p>
					</PureForm>
				</PrimaryCard>
			)}
			footer={(closeHandler) => (
				<div className='flex items-center justify-end gap-2 px-4 py-3'>
					<PrimaryButton
						boxProps={{ className: 'min-w-37.5' }}
						content='خروج'
						startIcon={<DoorOpen size={17} strokeWidth='1.5' />}
						type='submit'
						color='danger'
						onClick={logoutHandler}
						loading={loading}
					/>
					<PrimaryButton
						boxProps={{ className: 'min-w-37.5' }}
						color='neutral'
						content='بازگشت'
						startIcon={<Undo2 size={17} strokeWidth='1.5' />}
						disabled={loading}
						onClick={closeHandler}
					/>
				</div>
			)}
		/>
	);
};

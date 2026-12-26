'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

import { PrimaryModal } from '@/components/atom';
import { motionPresets } from '@/lib';
import * as paths from '@/lib/paths';
import { cn } from '@/lib/utils';
import * as organism_login from '@/zustand/organism/login';
import * as universal_account from '@/zustand/universal/account';

import { CheckOtp, SendInfo } from './components';

// ─── Types ──────────────────────────────────────────────────────────────────

export type LoginProps = {
	boxProps?: React.ComponentProps<'div'>;
	onClose?: () => void;
	onOk?: () => void;
	modalMode?: boolean;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const Login: React.FC<LoginProps> = ({ boxProps, modalMode, onClose, onOk }) => {
	const currentStep = organism_login.useStore((s) => s.currentStep);
	const userLoginInfo = universal_account.useStore((s) => s.userLoginInfo);

	const router = useRouter();
	const reduceMotion = useReducedMotion();

	// The session cookie is set server-side by the BFF, so the destination has to be re-requested
	// from the server: `refresh()` re-runs the protected layout that reads it, and `replace()` keeps
	// the sign-in page out of the back stack.
	useEffect(() => {
		if (userLoginInfo) {
			if (onOk) onOk();
			else if (onClose) onClose();
			else {
				router.replace(paths.home());
				router.refresh();
			}
		}
	}, [!!userLoginInfo]);

	useEffect(() => () => organism_login.reset(), []);

	if (userLoginInfo || userLoginInfo === undefined) return null;

	// ─── Render Helpers ──────────────────────────────────────────────────────

	const stepSwitch = () => (
		<AnimatePresence mode='wait' initial={false}>
			<motion.div
				key={currentStep}
				initial={reduceMotion ? false : { opacity: 0, x: motionPresets.DISTANCE.lg }}
				animate={reduceMotion ? {} : { opacity: 1, x: 0 }}
				exit={reduceMotion ? {} : { opacity: 0, x: -motionPresets.DISTANCE.lg }}
				transition={{ duration: motionPresets.DURATION.base, ease: motionPresets.EASE }}
			>
				{currentStep === 'sendInfo' && <SendInfo />}
				{currentStep === 'checkOtp' && <CheckOtp />}
			</motion.div>
		</AnimatePresence>
	);

	return modalMode ? (
		<PrimaryModal
			boxProps={{ className: 'app-wrapper' }}
			onClose={() => onClose?.()}
			backdropDisable
			placement='bottom'
			size='full'
			body={() => (
				<div {...boxProps} className={cn('relative min-h-dvh', boxProps?.className)}>
					<div className='px-4 pt-12.5'>{stepSwitch()}</div>
				</div>
			)}
		/>
	) : (
		<div {...boxProps} className={cn(boxProps?.className)}>
			{stepSwitch()}
		</div>
	);
};

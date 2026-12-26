'use client';

import { useEffect, useState } from 'react';

import { ArrowRight, ShieldCheck } from 'lucide-react';

import { OtpInput, PrimaryButton, PureForm } from '@/components/atom';
import { useApiMutation, useFormValidation, useTimer } from '@/hooks';
import { zodValidate } from '@/lib';
import { API } from '@/services';
import * as organism_login from '@/zustand/organism/login';
import * as universal_account from '@/zustand/universal/account';

export type CheckOtpProps = {
	boxProps?: React.ComponentProps<'div'>;
};

export const CheckOtp: React.FC<CheckOtpProps> = ({ boxProps }) => {
	const checkOtp = organism_login.useStore((s) => s.checkOtp);
	const credentials = organism_login.useStore((s) => s.sendInfo.form);
	const { form, challengeId, cellphone, expiresIn } = checkOtp;

	const timerData = useTimer(expiresIn || 120, true);

	const login = useApiMutation(API.Auth.Endpoint.login);
	const verifyOtp = useApiMutation(API.Auth.Endpoint.verifyOtp);

	// Re-running login re-issues the OTP code and returns a fresh `challengeId`.
	const resendHandler = () =>
		login.call(
			{ username: credentials.username.trim(), password: credentials.password },
			{
				onOk: (data) => {
					if (typeof data.challengeId === 'string' && data.challengeId) {
						organism_login.changeScope.checkOtp({
							challengeId: data.challengeId,
							cellphone: typeof data.cellphone === 'string' ? data.cellphone : cellphone,
							expiresIn: typeof data.expiresIn === 'number' ? data.expiresIn : expiresIn,
						});
					}
					timerData.resetTimer(typeof data.expiresIn === 'number' ? data.expiresIn : expiresIn || 120, true);
				},
			},
		);

	const submitHandler = () =>
		verifyOtp.call({ challengeId, code: form.code }, { onOk: (data) => universal_account.actions.login({ data }) });

	const backHandler = () => organism_login.changeScope.state({ currentStep: 'sendInfo' });

	const validation = useFormValidation({
		code: {
			schema: zodValidate.Schema.otp,
			value: form.code,
			label: 'کد یکبار مصرف',
		},
	});

	// One auto-submit only: a browser autofill completes the field instantly, and re-firing on every
	// valid edit would replay the verification.
	const [autoSubmitted, setAutoSubmitted] = useState(false);

	useEffect(() => {
		if (validation.fields.code.isValid && !autoSubmitted) {
			setAutoSubmitted(true);
			submitHandler();
		}
	}, [validation.fields.code.isValid]);

	return (
		<div {...boxProps}>
			<button
				type='button'
				onClick={backHandler}
				className='mb-4 inline-flex items-center gap-1.5 text-sm text-text-tertiary transition-colors hover:text-text-primary'
			>
				<ArrowRight size={16} strokeWidth={1.8} />
				بازگشت
			</button>

			<div className='mb-6 text-center sm:text-start'>
				<span className='mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 text-primary'>
					<ShieldCheck size={22} strokeWidth={1.7} />
				</span>
				<h1 className='text-xl font-bold text-text-primary'>تایید ورود دو مرحله‌ای</h1>
				<p className='mt-1.5 text-sm text-text-tertiary'>
					{cellphone ? `کد پیامک‌شده به ${cellphone} را وارد کنید` : 'کد یکبار مصرف ارسال‌شده را وارد کنید'}
				</p>
			</div>

			<PureForm boxProps={{ className: 'flex flex-col gap-2' }}>
				<OtpInput
					boxProps={{ className: 'w-full pb-2' }}
					size='lg'
					label={validation.fields.code.label}
					value={form.code}
					onChange={(value) => organism_login.changeScope.checkOtp.form({ code: value })}
					isValid={validation.fields.code.isValid && null}
					focus
				/>

				<div className='flex min-h-6 items-center justify-center'>
					{timerData.timer > 0 ? (
						<div className='flex items-center gap-1 text-sm'>
							<span className='font-semibold tabular-nums text-primary'>{timerData.timer}</span>
							<span className='text-text-tertiary'>ثانیه تا ارسال مجدد</span>
						</div>
					) : (
						!login.isLoading && (
							<button
								type='button'
								onClick={resendHandler}
								className='cursor-pointer text-sm text-primary underline-offset-4 hover:underline'
							>
								ارسال مجدد کد
							</button>
						)
					)}
				</div>

				<div className='mt-5 w-full'>
					<PrimaryButton
						content='تایید و ورود'
						loading={verifyOtp.isLoading}
						onClick={submitHandler}
						disabled={!validation.isValidForm}
						disabledMessage={validation?.firstInvalidLabeledMessage || ''}
						size='lg'
						type='submit'
					/>
				</div>
			</PureForm>
		</div>
	);
};

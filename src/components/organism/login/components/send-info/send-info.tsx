'use client';

import { useEffect, useState } from 'react';

import { Lock, RefreshCw, Shield, User2 } from 'lucide-react';

import { PrimaryButton, PrimaryInput, PureForm } from '@/components/atom';
import { PasswordInput } from '@/components/molecule';
import { useApiMutation, useFormValidation } from '@/hooks';
import { zodValidate } from '@/lib';
import { API } from '@/services';
import * as organism_login from '@/zustand/organism/login';
import * as universal_account from '@/zustand/universal/account';

// `'challengeId' in data` cannot narrow the union on its own: both DTOs carry the open backend
// index signature, so every key is structurally present. The runtime check is the real test.
const readChallenge = (data: API.Auth.Type.LoginResultDTO): API.Auth.Type.LoginOtpDTO | null =>
	typeof data.challengeId === 'string' && data.challengeId ? (data as API.Auth.Type.LoginOtpDTO) : null;

// ─── Types ──────────────────────────────────────────────────────────────────

export type SendInfoProps = {
	boxProps?: React.ComponentProps<'div'>;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const SendInfo: React.FC<SendInfoProps> = ({ boxProps }) => {
	const form = organism_login.useStore((s) => s.sendInfo.form);
	const [captcha, setCaptcha] = useState<API.Auth.Type.CaptchaDTO | null>(null);

	const captchaMutation = useApiMutation(API.Auth.Endpoint.captcha);
	const login = useApiMutation(API.Auth.Endpoint.login);

	const loadCaptcha = () => {
		captchaMutation.call(undefined, {
			failToast: false,
			onOk: (data) => {
				if (data?.captchaId && data?.image) setCaptcha(data);
				else setCaptcha(null);
			},
		});
	};

	useEffect(() => {
		loadCaptcha();
	}, []);

	// The BFF answers one of two shapes: a sealed session plus the token-free profile, or a
	// challenge carrying `challengeId`, `cellphone` and `expiresIn`. Neither ever holds a token.
	const submitHandler = () => {
		login.call(
			{
				username: form.username.trim(),
				password: form.password,
				...(captcha?.captchaId ? { captchaId: captcha.captchaId, captchaCode: form.captchaCode.trim() } : {}),
			},
			{
				onOk: (data) => {
					const challenge = readChallenge(data);
					if (challenge) {
						organism_login.changeScope.state({ currentStep: 'checkOtp' });
						organism_login.changeScope.checkOtp({
							challengeId: challenge.challengeId,
							cellphone: challenge.cellphone ?? '',
							expiresIn: challenge.expiresIn ?? 120,
						});
						return;
					}

					universal_account.actions.login({ data: data as API.Auth.Type.LoginDTO });
				},
				onError: () => {
					if (captcha?.captchaId) {
						organism_login.changeScope.sendInfo.form({ captchaCode: '' });
						loadCaptcha();
					}
				},
			},
		);
	};

	const validation = useFormValidation({
		username: {
			schema: zodValidate.Schema.username,
			value: form.username,
			label: 'نام کاربری',
			placeholder: 'نام کاربری خود را وارد کنید',
		},
		password: {
			schema: zodValidate.Schema.password,
			value: form.password,
			label: 'رمز عبور',
			placeholder: 'رمز عبور خود را وارد کنید',
		},
	});

	const captchaReady = !captcha?.captchaId || form.captchaCode.trim().length > 0;
	const canSubmit = validation.isValidForm && captchaReady;

	return (
		<div {...boxProps}>
			<div className='mb-7 text-center sm:text-start'>
				<h1 className='text-xl font-bold text-text-primary'>ورود به حساب کاربری</h1>
				<p className='mt-1.5 text-sm text-text-tertiary'>برای ادامه، اطلاعات حساب خود را وارد کنید</p>
			</div>

			<PureForm boxProps={{ className: 'flex flex-col gap-2 animate-rows' }}>
				<PrimaryInput
					boxProps={{ className: 'w-full' }}
					label={validation.fields.username.label}
					placeholder={validation.fields.username.placeholder}
					value={form.username}
					onChange={(value) => organism_login.changeScope.sendInfo.form({ username: value })}
					isValid={validation.fields.username.isValid && null}
					prefix={() => <User2 size={18} strokeWidth={1.6} />}
					focus
					maxLength={100}
					required
				/>

				<PasswordInput
					boxProps={{ className: 'w-full' }}
					label={validation.fields.password.label}
					placeholder={validation.fields.password.placeholder}
					value={form.password}
					onChange={(value) => organism_login.changeScope.sendInfo.form({ password: value })}
					isValid={validation.fields.password.isValid && null}
					prefix={() => <Lock size={18} strokeWidth={1.6} />}
					maxLength={128}
					required
				/>

				{captcha?.image && (
					<div className='flex flex-col gap-2'>
						<div className='flex items-center justify-between gap-2 rounded-xl border border-divider/30 bg-surface-secondary p-2'>
							<img
								src={captcha.image.startsWith('data:') ? captcha.image : `data:image/png;base64,${captcha.image}`}
								alt='تصویر امنیتی'
								className='h-10 rounded-lg object-contain'
							/>
							<button
								type='button'
								onClick={loadCaptcha}
								disabled={captchaMutation.isLoading}
								aria-label='بارگذاری مجدد تصویر امنیتی'
								className='inline-flex size-9 items-center justify-center rounded-lg text-text-tertiary transition-colors hover:bg-surface-tertiary hover:text-text-primary'
							>
								<RefreshCw size={16} strokeWidth={1.8} />
							</button>
						</div>

						<PrimaryInput
							boxProps={{ className: 'w-full' }}
							label='کد امنیتی'
							placeholder='اعداد تصویر را وارد کنید'
							value={form.captchaCode}
							onChange={(value) => organism_login.changeScope.sendInfo.form({ captchaCode: value })}
							prefix={() => <Shield size={18} strokeWidth={1.6} />}
							maxLength={10}
							required
						/>
					</div>
				)}

				<div className='mt-5 w-full'>
					<PrimaryButton
						content='ورود به سامانه'
						loading={login.isLoading}
						onClick={submitHandler}
						disabled={!canSubmit}
						disabledMessage={
							canSubmit ? '' : `${validation.firstInvalidLabeledMessage || 'لطفاً کد امنیتی را وارد کنید'}`
						}
						type='submit'
						size='lg'
						color='primary'
						variant='ghost'
					/>
				</div>
			</PureForm>
		</div>
	);
};

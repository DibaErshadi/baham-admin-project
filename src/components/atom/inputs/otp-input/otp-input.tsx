'use client';

import type React from 'react';
import { useEffect, useId, useRef, useState } from 'react';

import { Convert } from '@/helper';
import { cn } from '@/lib/utils';

export type OtpInputSize = 'sm' | 'md' | 'lg';

export type OtpInputProps = {
	boxProps?: React.ComponentProps<'div'>;
	labelProps?: React.ComponentProps<'div'>;
	elProps?: React.InputHTMLAttributes<HTMLInputElement>;
	//
	labelColor?: string;
	bgColor?: string;
	disableBgColor?: string;
	textColor?: string;
	disableTextColor?: string;
	placeholderTextColor?: string;
	borderColor?: string;
	fillBorderColor?: string;
	disableBorderColor?: string;
	//
	size?: OtpInputSize;
	length?: number;
	//
	value?: string | number;
	label?: string;
	//
	onChange?: null | ((value: string, event: React.SyntheticEvent<HTMLInputElement>) => void);
	focus?: boolean;
	disabled?: boolean;
	readOnly?: boolean;
	required?: boolean;
	ltr?: boolean;
	isValid?: boolean | null;
	validationMessage?: string | false;
	message?: string | null | React.JSX.Element;
};

export const OtpInput: React.FC<OtpInputProps> = ({
	boxProps,
	labelProps,
	elProps,
	//label
	labelColor = 'text-text-tertiary',
	// Background Color
	bgColor = 'bg-surface-primary',
	disableBgColor = 'bg-surface-tertiary',
	// Text Color
	textColor = 'text-text-tertiary',
	disableTextColor = 'text-text-tertiary',
	placeholderTextColor = 'placeholder:text-text-tertiary/60',
	// Border Color
	borderColor = 'border-divider/40',
	fillBorderColor = 'border-divider/40',
	disableBorderColor = 'border-divider/40',

	size = 'md',
	length = 6,

	value = '',
	label = '',

	onChange = null,
	focus = false,
	disabled = false,
	readOnly = false,
	required = false,
	ltr,
	// Validation
	isValid = null,
	validationMessage = undefined,
	message = undefined,
}) => {
	const otpLength = length;
	const digits = Convert.faDigitToEn(value).replace(/\D/g, '').slice(0, otpLength);
	const [otpValues, setOtpValues] = useState<string[]>(() =>
		Array.from({ length: otpLength }, (_, i) => digits[i] ?? ''),
	);
	const otpsRef = useRef<HTMLInputElement[]>([]);
	const inputId = useId();
	const validationMessageId = `${inputId}-validation`;

	useEffect(() => {
		// Preserve empty positions during editing; reconcile only external value/length changes.
		setOtpValues((current) =>
			current.length === otpLength && current.join('') === digits
				? current
				: Array.from({ length: otpLength }, (_, i) => digits[i] ?? ''),
		);
	}, [digits, otpLength]);

	useEffect(() => {
		if (focus) {
			otpsRef.current?.[0]?.focus();
		}
	}, [focus]);

	const changeOtpHandler = (val: string, i: number, event: React.SyntheticEvent<HTMLInputElement>) => {
		if (disabled || readOnly || !/^\d*$/.test(val)) return;
		const updatedValues = [...otpValues];
		const nextDigits = val.slice(0, otpLength - i).split('');
		if (!nextDigits.length) updatedValues[i] = '';
		nextDigits.forEach((digit, index) => {
			updatedValues[i + index] = digit;
		});
		setOtpValues(updatedValues);
		onChange?.(updatedValues.join(''), event);

		if (val) {
			otpsRef.current[Math.min(i + nextDigits.length, otpLength - 1)]?.focus();
		}
	};

	const otpKeyDownHandler = (e: React.KeyboardEvent<HTMLInputElement>, i: number) => {
		if (disabled || readOnly) return;
		if (e.key === 'Backspace') {
			e.preventDefault();
			if (otpValues[i] === '' && i > 0) {
				otpsRef.current[i - 1]?.focus();
			} else {
				changeOtpHandler('', i, e);
			}
		}
	};

	const pasteOtpHandler = (e: React.ClipboardEvent<HTMLInputElement>, startIndex: number) => {
		if (disabled || readOnly) return;
		e.preventDefault();
		const pastedDigits = Convert.faDigitToEn(e.clipboardData.getData('text')).replace(/\D/g, '');
		if (pastedDigits) changeOtpHandler(pastedDigits, startIndex, e);
	};

	const isSuccess = isValid === true && digits.length > 0;
	const isDanger = isValid === false && digits.length > 0;
	const hasValidationMessage = !message && !disabled && !!validationMessage && (isSuccess || isDanger);

	const borderColorClass =
		(disabled && disableBorderColor) ||
		(isSuccess && 'border-success') ||
		(isDanger && 'border-danger') ||
		(value && fillBorderColor) ||
		borderColor ||
		'';

	const bgColorClass = (disabled && disableBgColor) || bgColor || '';
	const textColorClass = (disabled && disableTextColor) || textColor || '';
	const labelColorClass = (isDanger && 'text-danger') || labelColor || '';

	const sizeMap: Record<OtpInputSize, { row: string; cell: string; input: string; label: string }> = {
		sm: { row: 'gap-1.5', cell: 'max-w-11', input: 'min-h-9 text-sm', label: 'text-xs min-h-6' },
		md: { row: 'gap-2', cell: 'max-w-14', input: 'min-h-11 text-base', label: 'text-sm min-h-7' },
		lg: { row: 'gap-2', cell: 'max-w-18.75', input: 'min-h-12.5 text-base', label: 'text-sm min-h-7.5' },
	};

	const dims = sizeMap[size];

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div className='relative'>
				<div {...labelProps} className={cn(labelProps?.className, labelColorClass, dims.label, 'px-0.5')}>
					{label || ''}
				</div>

				<div className={cn('relative grow flex flex-row-reverse items-center justify-around pt-2 text-sm', dims.row)}>
					{new Array(otpLength).fill(' ').map((_item, i) => (
						<div
							key={i}
							className={cn('border rounded-md w-full', dims.cell, borderColorClass, bgColorClass, textColorClass)}
						>
							<input
								{...elProps}
								type='text'
								inputMode='numeric'
								aria-label={`${label || 'کد یکبار مصرف'}، رقم ${i + 1} از ${otpLength}`}
								aria-invalid={isDanger ? true : undefined}
								aria-required={required || undefined}
								aria-describedby={hasValidationMessage ? validationMessageId : undefined}
								className={cn(
									'p-1 text-center grow w-full',
									dims.input,
									elProps?.className,
									'letter-spacing-2',
									ltr && 'dir-ltr text-right',
									'placeholder:text-sm',
									placeholderTextColor,
									'flex border-none outline-none bg-transparent text-inherit',
								)}
								placeholder={''}
								value={otpValues[i] ?? ''}
								onChange={(e) => changeOtpHandler(Convert.faDigitToEn(e.target.value), i, e)}
								onKeyDown={(e) => otpKeyDownHandler(e, i)}
								onPaste={(e) => pasteOtpHandler(e, i)}
								onFocus={(e) => {
									e.currentTarget.select();
									elProps?.onFocus?.(e);
								}}
								ref={(el) => {
									if (el) otpsRef.current[i] = el;
								}}
								disabled={disabled}
								readOnly={readOnly}
								maxLength={otpLength - i}
								autoComplete={i === 0 ? 'one-time-code' : 'off'}
							/>
						</div>
					))}
				</div>

				{hasValidationMessage && (
					<div id={validationMessageId} aria-live='polite' className='h-6.25 flex items-end text-xs pr-1'>
						{isSuccess && validationMessage && <span className='text-success'>{validationMessage || ''}</span>}
						{isDanger && validationMessage && <span className='text-danger'>{validationMessage || ''}</span>}
					</div>
				)}

				{message && typeof message === 'string' && (
					<div className='h-5 flex items-end text-xs pr-1'>
						{<span className='text-text-tertiary/70'>{message || ''}</span>}
					</div>
				)}

				{message && typeof message !== 'string' && message}
			</div>
		</div>
	);
};

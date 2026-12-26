'use client';

import type React from 'react';
import { useEffect, useId, useRef, useState } from 'react';

import { AnimatePresence, motion } from 'framer-motion';

import { Convert } from '@/helper';
import { motionPresets } from '@/lib';
import { cn } from '@/lib/utils';

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * Where the label lives.
 *
 * - `outside` — above the field. The default: it never overlaps the value, survives any field
 *   height, and is the easiest to scan down a dense form.
 * - `float` — rests inside the field and lifts onto the border when focused or filled. The border
 *   is cut open behind it (see the fieldset/legend below), not painted over.
 * - `inside` — small and static at the top of the field, value beneath it. Taller control (56px).
 */
export type InputLabelMode = 'outside' | 'float' | 'inside';

export type InputSize = 'xs' | 'sm' | 'md' | 'lg';

export type PrimaryInputProps = {
	children?: React.ReactNode;
	boxProps?: React.ComponentProps<'div'>;
	labelProps?: React.ComponentProps<'label'>;
	elProps?: React.HTMLAttributes<HTMLInputElement | HTMLTextAreaElement>;
	//
	size?: InputSize;
	textarea?: boolean;
	rows?: number | undefined;
	cols?: number | undefined;
	type?: 'text' | 'password';
	value?: string | number;
	placeholder?: string;
	label?: string;
	labelMode?: InputLabelMode;
	numeric?: boolean;
	priceMode?: boolean;
	otpMode?: boolean;
	enChar?: boolean;
	autoComplete?: boolean;
	//
	prefix?: string | (() => React.ReactNode) | React.JSX.Element;
	suffix?: string | (() => React.ReactNode) | React.JSX.Element;
	//
	/** The event is absent when the value comes from a picker rather than the field itself. */
	onChange?: null | ((value: string, event?: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void);
	focus?: boolean;
	disabled?: boolean;
	readOnly?: boolean;
	required?: boolean;
	maxLength?: number | undefined;
	ltr?: boolean;
	onFocus?: null | ((e?: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void);
	onBlur?: null | ((e?: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void);
	isValid?: boolean | null;
	showInvalidWhenEmpty?: boolean;
	validationMessage?: string | false;
	message?: string | null | React.JSX.Element;
};

// ─── Style Maps ───────────────────────────────────────────────────────────────

// Control heights land on `PrimaryButton`'s 4px grid once the 1px border is counted (28 / 32 / 40 / 48),
// so a field and a button of the same `size` sit flush in a filter bar. `inside` keeps its own,
// taller track because the label takes a line inside the control.
const sizeMap: Record<InputSize, { control: string; inside: string; text: string }> = {
	xs: { control: 'h-6.5 py-1', inside: 'h-9.5 pt-4 pb-0.5', text: 'text-xs' },
	sm: { control: 'h-7.5 py-1.5', inside: 'h-11.5 pt-5 pb-1', text: 'text-sm' },
	md: { control: 'h-9.5 py-2', inside: 'h-13.5 pt-6 pb-1.5', text: 'text-sm' },
	lg: { control: 'h-11.5 py-2.5', inside: 'h-15.5 pt-7 pb-2', text: 'text-base' },
};

// ─── Component ────────────────────────────────────────────────────────────────

export const PrimaryInput: React.FC<PrimaryInputProps> = ({
	children,
	boxProps,
	labelProps,
	elProps,
	//
	size = 'md',
	textarea = false,
	rows = 2,
	cols = 2,
	type = 'text',
	value = '',
	placeholder = '',
	label = '',
	labelMode = 'outside',

	numeric = false,
	priceMode = false,
	otpMode = false,
	enChar = false,
	autoComplete = false,

	prefix,
	suffix,

	onChange = null,
	focus = false,
	disabled = false,
	readOnly = false,
	required = false,
	maxLength = undefined,
	ltr,
	onFocus = null,
	onBlur = null,
	// Validation
	isValid = null,
	showInvalidWhenEmpty = false,
	validationMessage = undefined,
	message = undefined,
}) => {
	//
	const rf = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
	const inputId = useId();

	const [isFocus, setFocus] = useState(false);

	const onFocusHandler = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		setFocus(true);
		onFocus && onFocus(e);
	};

	const onBlurHandler = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		setFocus(false);
		onBlur && onBlur(e);
	};

	useEffect(() => {
		if (focus) {
			rf.current?.focus();
		}
	}, []);

	const changeInput = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		if (priceMode) e.target.value = e.target.value.replaceAll(',', '');
		if (numeric || priceMode || otpMode) e.target.value = Convert.faDigitToEn(e.target.value);
		if (enChar) e.target.value = e.target.value.replace(/[^\p{ASCII}]/gu, '');
		if ((numeric || priceMode || otpMode) && Number.isNaN(Number(e.target.value))) return;
		if (onChange) onChange(e.target.value || '', e);
	};

	// ─── Computed ───────────────────────────────────────────────────────────────

	const hasValue = value !== '' && value !== null && value !== undefined;
	const isSuccess = isValid === true && hasValue;
	const isDanger = isValid === false && (hasValue || showInvalidWhenEmpty);
	const validationMessageId = `${inputId}-validation`;
	const hasValidationMessage = !message && !disabled && !!validationMessage && (isSuccess || isDanger);

	// A field is a recess in the card, not another sheet of paper on it: one step off `surface-primary`
	// reads as inset in both themes, where a hairline border alone disappears against a dark card. The
	// resting edge is faint and focus promotes it to the brand, so the active field is unmistakable.
	const borderColorClass =
		(disabled && 'border-divider/25') ||
		(isSuccess && 'border-success') ||
		(isDanger && 'border-danger') ||
		(isFocus && 'border-primary/60') ||
		(hasValue && 'border-divider/40') ||
		'border-divider/30';

	const bgColorClass = disabled ? 'bg-surface-tertiary' : 'bg-surface-secondary';
	const textColorClass = disabled ? 'text-text-tertiary' : 'text-text-primary';

	const dims = sizeMap[size];

	const formattedValue = priceMode ? Convert.addThousandSeparator(value) : (value ?? '');

	const modeClass = (otpMode && 'letter-spacing-2') || ((numeric || priceMode || otpMode) && 'dir-X') || '';

	const hasLabel = !!label;

	const isFloatMode = hasLabel && labelMode === 'float';
	const isInsideMode = hasLabel && labelMode === 'inside';
	const isOutsideMode = hasLabel && labelMode === 'outside';

	// Float only: the label sits on the value line until there is something to make room for.
	const isFloated = isFocus || hasValue;
	// …and the placeholder would sit underneath it, so it waits until the label has lifted away.
	const effectivePlaceholder = isFloatMode && !isFloated ? '' : placeholder;

	// A colour change above a dense form reads as noise, so only `float` — where the label is part of
	// the field's own chrome — follows focus.
	const labelToneClass =
		(disabled && 'text-text-tertiary/60') ||
		(isDanger && 'text-danger') ||
		(isFloatMode && isFocus && 'text-primary') ||
		'text-text-secondary';

	// The label is offset past a leading adornment wherever it shares the value line.
	const labelInlineOffsetClass = prefix ? 'right-12' : 'right-3';

	const labelText = (
		<>
			{label}
			{required && <span className='text-danger'> *</span>}
		</>
	);

	// ─── Render Helpers ─────────────────────────────────────────────────────────

	const inputClassName = cn(
		'grow w-full px-3 leading-6',
		textarea ? 'min-h-20 py-2.5' : dims.control,
		// `inside` gives the label its own line inside the control, so the value is pushed down and the
		// box grows a step taller. Every other mode keeps the plain control height.
		isInsideMode && (textarea ? 'min-h-24 pt-7 pb-2.5' : dims.inside),
		elProps?.className,
		modeClass,
		ltr && 'dir-ltr text-right',
		'placeholder:text-sm placeholder:font-light placeholder:text-text-tertiary/60',
		'flex border-none outline-none bg-transparent text-inherit',
		textarea && 'resize-none',
	);

	const sharedInputProps = {
		id: inputId,
		// Only a fallback: with a `label` the control is named through the `<label htmlFor>` association.
		// Declared before the spread so a caller's own `elProps['aria-label']` still wins.
		'aria-label': hasLabel ? undefined : placeholder || undefined,
		'aria-invalid': isDanger ? true : undefined,
		'aria-describedby': hasValidationMessage ? validationMessageId : undefined,
		'aria-required': required || undefined,
		placeholder: effectivePlaceholder,
		value: formattedValue,
		onChange: changeInput,
		disabled,
		readOnly,
		onFocus: onFocusHandler,
		onBlur: onBlurHandler,
		maxLength: otpMode ? 6 : maxLength,
		autoComplete: autoComplete ? ('on' as const) : ('off' as const),
	};

	const renderAdornment = (content: NonNullable<PrimaryInputProps['prefix']>, isPrefix: boolean) => (
		<span
			className={cn(
				'flex h-full min-h-7.5 min-w-10 items-center justify-center text-sm text-text-tertiary',
				isPrefix && typeof content !== 'function' && 'border-l border-divider/30',
			)}
		>
			{typeof content === 'function' ? content() : content}
		</span>
	);

	// ─── Render ─────────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			{isOutsideMode && (
				<label
					{...labelProps}
					htmlFor={inputId}
					className={cn(
						'mb-1.5 block text-sm font-medium transition-colors duration-200 motion-reduce:transition-none',
						labelToneClass,
						labelProps?.className,
					)}
				>
					{labelText}
				</label>
			)}

			<div
				className={cn(
					'relative flex w-full items-center gap-2 rounded-md transition-[border-color,box-shadow,background-color] duration-200 ease-premium motion-reduce:transition-none',
					dims.text,
					// In float mode the border belongs to the fieldset below — the only way to leave a real
					// gap for the label instead of masking the line with a background colour. The shell keeps
					// a transparent one so the box model, and therefore the control height, stays identical
					// across modes.
					'border',
					isFloatMode ? 'border-transparent' : borderColorClass,
					isFocus ? cn('ring-3 ring-primary/15', isFloatMode && 'ring-inset') : 'ring-0 ring-transparent',
					bgColorClass,
					textColorClass,
				)}
			>
				{(isFloatMode || isInsideMode) && (
					<label
						{...labelProps}
						htmlFor={inputId}
						className={cn(
							'pointer-events-none absolute z-10 transition-[color,font-size,inset,transform] duration-200 ease-premium motion-reduce:transition-none',
							labelToneClass,
							// arch-allow: leading-with-text — floating/inside labels require fixed line box height so the label does not overlap the input value.
							isInsideMode && cn('top-1.5 text-xs leading-4 font-medium', labelInlineOffsetClass),
							// Floated: centred on the border line it is cutting through.
							isFloatMode &&
								(isFloated
									? // arch-allow: leading-with-text — floated notch label requires fixed 16px box
										'-top-px right-2.5 isolate -translate-y-1/2 px-2 text-xs leading-4 font-medium'
									: // arch-allow: leading-with-text — resting placeholder label requires fixed 20px box
										cn('top-1/2 -translate-y-1/2 text-sm leading-5 opacity-70', labelInlineOffsetClass)),
							labelProps?.className,
						)}
					>
						{isFloatMode && isFloated && (
							<span aria-hidden='true' className={cn('absolute inset-x-0 bottom-0 -z-10 h-1/2', bgColorClass)} />
						)}
						{labelText}
					</label>
				)}

				{!!prefix && renderAdornment(prefix, true)}

				{textarea ? (
					<textarea {...sharedInputProps} {...elProps} ref={rf} className={inputClassName} rows={rows} cols={cols} />
				) : (
					<input {...sharedInputProps} {...elProps} type={type} ref={rf} className={inputClassName} />
				)}

				{/* arch-allow: leading-with-text — standalone required asterisk needs zero extra line-height */}
				{required && !hasLabel && (
					<span className='absolute top-1.5 inset-e-2 text-xs leading-none text-danger'>*</span>
				)}

				{!!suffix && renderAdornment(suffix, false)}

				{isFloatMode && (
					<fieldset
						aria-hidden='true'
						className={cn(
							// The legend cuts a real border gap. Only the label's lower half carries the control surface,
							// hiding the inset focus ring while its transparent upper half still matches any parent.
							'pointer-events-none absolute inset-x-0 -top-1.25 bottom-0 min-w-0 rounded-md border px-2 transition-[border-color] duration-200 ease-premium motion-reduce:transition-none',
							borderColorClass,
						)}
					>
						{/* The legend needs a real height — a zero-height one does not displace the border at all.
						    It is 10px tall and the fieldset is raised by half that, so the drawn line lands back
						    on the shell's own top edge. */}
						<legend
							className={cn(
								'invisible block h-2.5 w-auto overflow-hidden p-0 whitespace-nowrap transition-[max-width] duration-200 ease-premium motion-reduce:transition-none',
								isFloated ? 'max-w-full' : 'max-w-0',
							)}
						>
							<span className='inline-block px-2 text-xs font-medium'>{labelText}</span>
						</legend>
					</fieldset>
				)}
			</div>

			<AnimatePresence initial={false}>
				{hasValidationMessage && (
					<motion.div
						id={validationMessageId}
						aria-live='polite'
						key={isDanger ? 'danger' : 'success'}
						variants={motionPresets.fadeDown(0, motionPresets.DURATION.fast, motionPresets.DISTANCE.sm / 2)}
						initial='hidden'
						animate='visible'
						exit='exit'
						className='min-h-6.25 flex items-end text-xs pr-1'
					>
						{isSuccess && validationMessage && <span className='text-success'>{validationMessage || ''}</span>}
						{isDanger && validationMessage && <span className='text-danger'>{validationMessage || ''}</span>}
					</motion.div>
				)}
			</AnimatePresence>

			{message && typeof message === 'string' && (
				<div className='min-h-5 flex items-end text-xs pr-1'>
					<span className='text-text-tertiary/70'>{message || ''}</span>
				</div>
			)}

			{message && typeof message !== 'string' && message}

			{children}
		</div>
	);
};

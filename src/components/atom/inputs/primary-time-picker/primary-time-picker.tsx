'use client';

import { useState } from 'react';

import { Clock3 } from 'lucide-react';

import { PrimaryButton } from '@/components/atom/buttons';
import { PrimaryModal } from '@/components/atom/modals';
import { cn } from '@/lib/utils';

import { PrimaryInput } from '../primary-input/primary-input';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PrimaryTimepickerProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	value?: string;
	onChange?: (value: string) => void;
	label?: string;
	placeholder?: string;
	minHour?: number;
	maxHour?: number;
	minuteStep?: number;
	disabled?: boolean;
	required?: boolean;
	isValid?: boolean | null;
	validationMessage?: string;
};

type TimePart = 'hour' | 'minute';

// ─── Helpers ────────────────────────────────────────────────────────────────

const padTimePart = (value: number): string => String(value).padStart(2, '0');

const normalizeTime = (value: string, minHour: number, maxHour: number): string | null => {
	const match = /^(\d{1,2}):(\d{1,2})$/.exec(value);
	if (!match) return null;

	const hour = Number(match[1]);
	const minute = Number(match[2]);
	if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
	if (hour < minHour || hour > maxHour || minute < 0 || minute > 59) return null;

	return `${padTimePart(hour)}:${padTimePart(minute)}`;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryTimepicker: React.FC<PrimaryTimepickerProps> = ({
	boxProps,
	//
	value = '',
	onChange,
	label = 'ساعت',
	placeholder = 'انتخاب ساعت',
	minHour = 0,
	maxHour = 23,
	minuteStep = 1,
	disabled = false,
	required = false,
	isValid = null,
	validationMessage,
}) => {
	const safeMinHour = Math.max(0, Math.min(23, minHour));
	const safeMaxHour = Math.max(safeMinHour, Math.min(23, maxHour));
	const safeMinuteStep = Math.max(1, Math.min(60, Math.floor(minuteStep)));
	const normalizedValue = normalizeTime(value, safeMinHour, safeMaxHour);
	const fallbackValue = `${padTimePart(safeMinHour)}:00`;

	const [isOpen, setIsOpen] = useState(false);
	const [draftValue, setDraftValue] = useState(normalizedValue ?? fallbackValue);

	// ─── Computed ─────────────────────────────────────────────────────────────

	const hours = Array.from({ length: safeMaxHour - safeMinHour + 1 }, (_, index) => padTimePart(safeMinHour + index));
	const minutes = Array.from({ length: Math.ceil(60 / safeMinuteStep) }, (_, index) =>
		padTimePart(index * safeMinuteStep),
	).filter((minute) => Number(minute) < 60);
	const [selectedHour = padTimePart(safeMinHour), selectedMinute = '00'] = draftValue.split(':');

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const openHandler = () => {
		if (disabled) return;
		setDraftValue(normalizedValue ?? fallbackValue);
		setIsOpen(true);
	};

	const closeHandler = () => setIsOpen(false);

	const keyDownHandler = (event: React.KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		openHandler();
	};

	const timePartChangeHandler = (part: TimePart, nextValue: string) => {
		setDraftValue(part === 'hour' ? `${nextValue}:${selectedMinute}` : `${selectedHour}:${nextValue}`);
	};

	const confirmHandler = (onClose: () => void) => {
		onChange?.(draftValue);
		onClose();
	};

	// ─── Render Helpers ───────────────────────────────────────────────────────

	const timeColumnRender = (title: string, values: string[], selectedValue: string, part: TimePart) => (
		<div className='flex min-w-0 flex-1 flex-col gap-2'>
			<span className='text-center text-xs font-medium text-text-tertiary'>{title}</span>
			<div className='flex max-h-60 flex-col gap-1 overflow-y-auto rounded-xl border border-divider/40 bg-surface-secondary p-1.5'>
				{values.map((item) => {
					const isSelected = item === selectedValue;

					return (
						<button
							key={item}
							type='button'
							aria-pressed={isSelected}
							className={cn(
								'flex min-h-9 shrink-0 items-center justify-center rounded-md text-sm tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40',
								isSelected
									? 'bg-primary font-medium text-on-primary'
									: 'text-text-secondary hover:bg-surface-tertiary hover:text-text-primary',
							)}
							onClick={() => timePartChangeHandler(part, item)}
						>
							{item}
						</button>
					);
				})}
			</div>
		</div>
	);

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<div
				role='button'
				tabIndex={disabled ? -1 : 0}
				aria-disabled={disabled}
				aria-label={label}
				className={cn(!disabled && 'cursor-pointer')}
				onClick={openHandler}
				onKeyDown={keyDownHandler}
			>
				<PrimaryInput
					value={normalizedValue ?? ''}
					label={label}
					placeholder={placeholder}
					suffix={<Clock3 size={18} strokeWidth={1.7} />}
					readOnly
					disabled={disabled}
					required={required}
					isValid={isValid}
					validationMessage={validationMessage}
					ltr
					elProps={{ tabIndex: -1 }}
				/>
			</div>

			{isOpen && (
				<PrimaryModal
					header='انتخاب ساعت'
					size='xs'
					onClose={closeHandler}
					bodyProps={{ className: 'p-4' }}
					body={() => (
						<div className='flex flex-col gap-4'>
							<div
								dir='ltr'
								className='flex min-h-14 items-center justify-center rounded-xl border border-primary/35 bg-primary/5 text-2xl font-semibold tabular-nums text-primary'
							>
								{draftValue}
							</div>
							<div className='flex gap-3' dir='ltr'>
								{timeColumnRender('ساعت', hours, selectedHour, 'hour')}
								{timeColumnRender('دقیقه', minutes, selectedMinute, 'minute')}
							</div>
						</div>
					)}
					footerProps={{ className: 'flex gap-2 border-t border-divider/40 p-4' }}
					footer={(onClose) => (
						<>
							<PrimaryButton
								boxProps={{ className: 'flex-1' }}
								content='انصراف'
								variant='outline'
								color='neutral'
								onClick={onClose}
							/>
							<PrimaryButton
								boxProps={{ className: 'flex-1' }}
								content='تأیید ساعت'
								onClick={() => confirmHandler(onClose)}
							/>
						</>
					)}
				/>
			)}
		</div>
	);
};

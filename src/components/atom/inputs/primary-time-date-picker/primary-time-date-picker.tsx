import { PrimaryDatepicker, PrimaryTimepicker } from '@/components/atom';
import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PrimaryTimeDatePickerProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	value?: string | number | null;
	onChange?: (value: string) => void;
	futureOnly?: boolean;
	required?: boolean;
	isValid?: boolean | null;
	validationMessage?: string;
};

// ─── Constants ──────────────────────────────────────────────────────────────

const DEFAULT_TIME = '00:00';

// ─── Helpers ────────────────────────────────────────────────────────────────

const getValidDate = (value: string | number | null | undefined): Date | null => {
	if (value === null || value === undefined || value === '') return null;

	const timestamp = Number(value);
	const date = new Date(timestamp);
	return Number.isFinite(timestamp) && !Number.isNaN(date.getTime()) ? date : null;
};

const getLocalTime = (date: Date): string =>
	`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

const combineLocalDateAndTime = (dateValue: string, timeValue: string): number | null => {
	const date = new Date(dateValue);
	const match = /^(\d{2}):(\d{2})$/.exec(timeValue);
	if (Number.isNaN(date.getTime()) || !match) return null;

	const hour = Number(match[1]);
	const minute = Number(match[2]);
	if (hour > 23 || minute > 59) return null;

	date.setHours(hour, minute, 0, 0);
	return date.getTime();
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryTimeDatePicker: React.FC<PrimaryTimeDatePickerProps> = ({
	boxProps,
	//
	value = '',
	onChange,
	futureOnly = false,
	required = false,
	isValid = null,
	validationMessage,
}) => {
	// ─── Computed ─────────────────────────────────────────────────────────────

	const selectedDate = getValidDate(value);
	const dateValue = selectedDate?.toISOString() ?? '';
	const timeValue = selectedDate ? getLocalTime(selectedDate) : DEFAULT_TIME;
	const showValidationMessage = isValid === false && !!validationMessage;

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const dateChangeHandler = (nextDate: string) => {
		if (!nextDate) {
			onChange?.('');
			return;
		}

		const timestamp = combineLocalDateAndTime(nextDate, selectedDate ? timeValue : DEFAULT_TIME);
		if (timestamp !== null) onChange?.(String(timestamp));
	};

	const timeChangeHandler = (nextTime: string) => {
		if (!dateValue) return;

		const timestamp = combineLocalDateAndTime(dateValue, nextTime);
		if (timestamp !== null) onChange?.(String(timestamp));
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn('grid grid-cols-12 gap-4', boxProps?.className)}>
			<PrimaryDatepicker
				boxProps={{ className: 'col-span-12 md:col-span-6' }}
				label='تاریخ'
				placeholder='انتخاب تاریخ'
				value={dateValue}
				onChange={dateChangeHandler}
				futureDate={futureOnly}
				required={required}
				isValid={isValid}
			/>

			<PrimaryTimepicker
				boxProps={{ className: 'col-span-12 md:col-span-6' }}
				label='ساعت'
				placeholder='انتخاب ساعت'
				value={timeValue}
				onChange={timeChangeHandler}
				required={required}
				isValid={isValid}
				disabled={!selectedDate}
			/>

			{showValidationMessage && (
				<div className='col-span-12 min-h-5 pr-1 text-xs text-danger' role='alert'>
					{validationMessage}
				</div>
			)}
		</div>
	);
};

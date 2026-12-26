import { useId } from 'react';

import { Check } from 'lucide-react';

import { cn } from '@/lib/utils';

// ─── Types ──────────────────────────────────────────────────────────────────

export type PrimaryCheckboxProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	labelClass?: string;
	label?: string | null;
	//
	value?: boolean;
	onChange?: ((value: boolean) => void) | null;
	readOnly?: boolean;
};

// ─── Component ──────────────────────────────────────────────────────────────

export const PrimaryCheckbox: React.FC<PrimaryCheckboxProps> = ({
	boxProps,
	//
	label = '',
	labelClass = '',
	//
	value = undefined,
	onChange = null,
	readOnly = false,
}) => {
	const checkboxId = useId();

	// ─── Computed ─────────────────────────────────────────────────────────────

	const isCheck = Boolean(value);
	const isInteractive = Boolean(onChange) && !readOnly;

	// ─── Handlers ─────────────────────────────────────────────────────────────

	const changeHandler = () => {
		if (!onChange || readOnly) return;
		onChange(!isCheck);
	};

	// ─── Render ───────────────────────────────────────────────────────────────

	return (
		<div {...boxProps} className={cn(boxProps?.className)}>
			<label
				htmlFor={checkboxId}
				className={cn('group inline-flex min-h-9 items-center gap-2', isInteractive && 'cursor-pointer', labelClass)}
			>
				<input
					id={checkboxId}
					type='checkbox'
					checked={isCheck}
					readOnly={!isInteractive}
					aria-readonly={readOnly || undefined}
					aria-label={label || 'انتخاب'}
					onChange={changeHandler}
					className='peer sr-only'
				/>
				<span
					aria-hidden='true'
					className={cn(
						'flex size-5 shrink-0 items-center justify-center rounded-md border-2 border-primary',
						isCheck ? 'bg-primary' : 'bg-surface-primary',
						isInteractive && 'group-active:scale-90',
						'transition-[background-color,border-color,transform] duration-200 ease-premium',
						'peer-focus-visible:ring-2 peer-focus-visible:ring-primary/45 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface-primary',
					)}
				>
					<Check
						aria-hidden='true'
						size={14}
						strokeWidth={3}
						className={cn(
							'text-on-primary transition-transform duration-200 ease-bounce',
							isCheck ? 'scale-100' : 'scale-0',
						)}
					/>
				</span>

				{label && <span>{label}</span>}
			</label>
		</div>
	);
};

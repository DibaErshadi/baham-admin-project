import { PrimaryInput } from '../primary-input/primary-input';

export type ColorInputProps = {
	boxProps?: React.ComponentProps<'div'>;
	//
	value: string;
	onChange: (value: string) => void;
	label?: string;
	disabled?: boolean;
	isValid?: boolean | null;
	validationMessage?: string;
};

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export const ColorInput: React.FC<ColorInputProps> = ({
	boxProps,
	//
	value,
	onChange,
	label = '',
	disabled = false,
	isValid = null,
	validationMessage,
}) => {
	const colorValue = HEX_COLOR.test(value) ? value : '#000000';

	const changeHandler = (nextValue: string) => onChange(nextValue.toLowerCase());

	const colorPicker = (
		<input
			type='color'
			aria-label={label || 'انتخاب رنگ'}
			value={colorValue}
			disabled={disabled}
			onChange={(event) => changeHandler(event.target.value)}
			className='size-7 cursor-pointer rounded-md border border-divider/40 bg-transparent p-0 disabled:cursor-not-allowed'
		/>
	);

	return (
		<PrimaryInput
			boxProps={boxProps}
			elProps={{ className: 'text-start!' }}
			label={label}
			value={value}
			placeholder='#000000'
			maxLength={7}
			disabled={disabled}
			ltr
			prefix={colorPicker}
			onChange={changeHandler}
			isValid={isValid}
			validationMessage={validationMessage}
		/>
	);
};

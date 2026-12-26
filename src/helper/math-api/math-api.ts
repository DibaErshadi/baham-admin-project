import { bigDecimal as vendoredBigDecimal } from './asset/big-decimal';

type BigDecimal = {
	add: (num1: string | number, num2: string | number) => string | number;
	subtract: (num1: string | number, num2: string | number) => string | number;
	multiply: (num1: string | number, num2: string | number) => string | number;
	divide: (num1: string | number, num2: string | number) => string | number;
	getPrettyValue: (num: string | number, digit: number, separator: string) => string;
};

/** The vendored bundle ships no types; this is the surface `MathAPI` actually calls. */
const bigDecimal = vendoredBigDecimal as BigDecimal;

/** Legacy contract: anything that is not a finite number counts as `0`. */
const toFinite = (value: number | string): number => {
	const num = typeof value === 'string' ? Number(value) : value;
	return Number.isFinite(num) ? num : 0;
};

export class MathAPI {
	static bigDecimal: BigDecimal = bigDecimal;

	/**
	 * Group a number with a thousands separator. Empty or non-numeric input is returned
	 * unchanged.
	 */
	static separate = (value: string | number, digit: number = 3, separator: string = ','): string | number => {
		if (value === '' || value === null || value === undefined || Number.isNaN(+value)) return value;

		return this.bigDecimal.getPrettyValue(toFinite(value), digit || 3, separator ?? ',') || '';
	};

	/** @deprecated Misspelling kept for compatibility — use {@link MathAPI.separate}. */
	static seperate = (value: string | number, digit: number = 3, seperator: string = ','): string | number =>
		this.separate(value, digit, seperator);

	/**
	 * `(number1 - number2) / number1 * 100`. Returns `0` when `number1` is `0`
	 * (the percentage is undefined there) or when either input is not numeric.
	 */
	static getDifferencePercent = (number1: string | number, number2: string | number): number => {
		const num1 = toFinite(number1);
		const num2 = toFinite(number2);

		if (num1 === 0) return 0;

		return this.multiply(this.divide(this.subtract(num1, num2), num1), 100);
	};

	/** Fold a list of numbers with one operation. Returns `0` for an unknown operation or no input. */
	static groupOperation = (
		operation: 'plus' | 'subtract' | 'multipy' | 'multiply' | 'divide',
		...numbers: (string | number)[]
	): number => {
		const method =
			(operation === 'plus' && this.plus) ||
			(operation === 'subtract' && this.subtract) ||
			((operation === 'multipy' || operation === 'multiply') && this.multiply) ||
			(operation === 'divide' && this.divide) ||
			null;

		if (!method || numbers.length === 0) return 0;

		return numbers.reduce<number>(
			(currentNumber, nextNumber, index) => (index === 0 ? toFinite(nextNumber) : method(currentNumber, nextNumber)),
			0,
		);
	};

	static plus = (number1: number | string, number2: number | string): number => this._operate('add', number1, number2);

	static subtract = (number1: number | string, number2: number | string): number =>
		this._operate('subtract', number1, number2);

	static multiply = (number1: number | string, number2: number | string): number =>
		this._operate('multiply', number1, number2);

	/** @deprecated Misspelling kept for compatibility — use {@link MathAPI.multiply}. */
	static multipy = (number1: number | string, number2: number | string): number => this.multiply(number1, number2);

	/** Division by `0` returns `0` — the long-standing contract of this class. */
	static divide = (number1: number | string, number2: number | string): number => {
		if (toFinite(number2) === 0) return 0;
		return this._operate('divide', number1, number2);
	};

	/**
	 * All four operations share the same contract: non-finite inputs are read as `0`, and a
	 * failure inside the decimal engine yields `0` rather than a throw.
	 */
	private static _operate = (
		method: 'add' | 'subtract' | 'multiply' | 'divide',
		number1: number | string,
		number2: number | string,
	): number => {
		try {
			const result = this.bigDecimal[method](String(toFinite(number1)), String(toFinite(number2)));
			const parsed = Number(result);

			return Number.isFinite(parsed) ? parsed : 0;
		} catch {
			return 0;
		}
	};
}

import { arabicCharProtoType, persianDigitProtoType } from '../prototypes';

/** ASCII → Persian digits, derived from the single Persian→ASCII table in `prototypes`. */
const englishDigitProtoType: Record<string, string> = Object.entries(persianDigitProtoType).reduce<
	Record<string, string>
>((result, [persian, ascii]) => {
	result[ascii] = persian;
	return result;
}, {});

/** A file input event, narrowed to the two members these helpers read. */
type FileInputEvent = { target: { value?: string | null; files?: FileList | null } };

const firstFile = (event: FileInputEvent | null | undefined): File | null => event?.target?.files?.[0] ?? null;

/** One file read to a Data URL, with the metadata a preview needs. */
export type ConvertedFile = { src: string; name: string; size: number; type: string };

export class Convert {
	//
	static faDigitToEn = (str: string | number = ''): string => {
		if (typeof str === 'number') str = String(str);

		return str.replace(/[۰-۹]/g, (num) => persianDigitProtoType[num] || num);
	};

	static enDigitToFa = (str: string | number = ''): string => {
		if (typeof str === 'number') str = String(str);

		return str.replace(/[0-9]/g, (num) => englishDigitProtoType[num] || num);
	};

	static arabicCharToFa = (str: string | number = ''): string => {
		if (typeof str === 'number') str = String(str);

		return str.replace(/[كدِبِزِذِشِسِىيي١٢٣٤٥٦٧٨٩٠]/g, (char) => arabicCharProtoType[char] || char);
	};

	/**
	 * Group the integer part of a numeric value with a thousands separator
	 * (precision-safe, string based). Non-numeric or empty input is returned unchanged.
	 */
	static addThousandSeparator = (value: string | number = '', separator: string = ','): string | number => {
		if (value === '' || value === null || value === undefined) return value;

		const str = String(value);
		if (Number.isNaN(Number(str))) return value;

		const negative = str.startsWith('-');
		const unsigned = negative ? str.slice(1) : str;
		const [intPart = '', decPart] = unsigned.split('.');
		const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, separator);

		return (negative ? '-' : '') + grouped + (decPart !== undefined ? '.' + decPart : '');
	};

	/**
	 * Read a list of `File` objects as Data URLs. The promise-based sibling of `fileToBase64`,
	 * for a multi-file picker or a drop event; a file that fails to read is dropped rather than
	 * rejecting the whole batch.
	 */
	static filesToBase64 = (files: File[]): Promise<ConvertedFile[]> =>
		Promise.all(
			files.map(
				(file) =>
					new Promise<ConvertedFile | null>((resolve) => {
						const reader = new FileReader();
						reader.onloadend = () => {
							if (reader.error || typeof reader.result !== 'string') return resolve(null);
							resolve({ src: reader.result, name: file.name, size: file.size, type: file.type });
						};
						reader.onerror = () => resolve(null);
						reader.readAsDataURL(file);
					}),
			),
		).then((results) => results.filter((result): result is ConvertedFile => result !== null));

	/**
	 * Read the first selected file as a Data URL. `cb` also receives the payload without the
	 * `data:…;base64,` prefix. `onError` fires for a read failure — without it a failed read
	 * is silent.
	 */
	static fileToBase64 = (
		e: FileInputEvent,
		cb: (
			result?: string | ArrayBuffer | null,
			base64?: string,
			data?: { size?: number; name?: string; type: string },
		) => unknown,
		onError?: (error: unknown) => unknown,
	) => {
		const file = firstFile(e);
		if (!file) return;

		const trimToBase64 = (readerResult: string | ArrayBuffer | null) =>
			typeof readerResult === 'string' ? readerResult.replace(/^data:[^;,]*;base64,/, '') : '';

		const { size, name, type } = file;

		const reader = new FileReader();
		reader.onloadend = () => {
			if (reader.error) return onError?.(reader.error);

			const base64 = trimToBase64(reader.result);
			return cb ? cb(reader.result, base64, { size, name, type }) : null;
		};
		reader.onerror = () => onError?.(reader.error);
		reader.readAsDataURL(file);
	};

	static fileToText = (
		e: FileInputEvent,
		cb: (result: string | ArrayBuffer | null) => unknown,
		onError?: (error: unknown) => unknown,
	) => {
		const file = firstFile(e);
		if (!file) return;

		const reader = new FileReader();

		reader.onload = () => (cb ? cb(reader.result) : null);
		reader.onerror = () => onError?.(reader.error);

		reader.readAsText(file, 'utf-8');
	};

	static colorToRgb(val: string): [number, number, number] | null {
		val = val.trim();
		const hexMatch = val.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
		if (hexMatch) {
			let hex = hexMatch?.[1];
			if (!hex) return null;
			if (hex.length === 3 || hex.length === 4) {
				hex = hex
					.split('')
					.map((c) => c + c)
					.join('');
			}
			if (hex.length === 6 || hex.length === 8) {
				const r = parseInt(hex.slice(0, 2), 16);
				const g = parseInt(hex.slice(2, 4), 16);
				const b = parseInt(hex.slice(4, 6), 16);
				return [r, g, b];
			}
		}
		const rgbMatch = val.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
		if (rgbMatch) {
			return [Math.round(Number(rgbMatch[1])), Math.round(Number(rgbMatch[2])), Math.round(Number(rgbMatch[3]))];
		}

		return null;
	}
}

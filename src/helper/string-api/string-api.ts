import { Convert } from '../convert/convert';

/** Zero-width non-joiner — the Persian "half space". */
const ZWNJ = '‌';

// Split on separators and on case/digit boundaries. Written with capture groups rather than
// lookbehind: a lookbehind is a *parse* error on older Safari, which would break the bundle.
const toWords = (value: string): string[] =>
	value
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.replace(/([A-Za-z])([0-9])/g, '$1 $2')
		.replace(/([0-9])([A-Za-z])/g, '$1 $2')
		.split(/[\s_\-.]+/)
		.filter(Boolean);

export class StringAPI {
	static camelize(str: string | number | null | boolean | undefined) {
		if (typeof str !== 'string') return '';

		return str
			.replace(/(?:^\w|[A-Z]|\b\w)/g, (word, index) => (index === 0 ? word.toLowerCase() : word.toUpperCase()))
			.replace(/\s+/g, '');
	}

	/** `''` for a non-string input, so every method below is safe on untrusted values. */
	private static _text(value: unknown): string {
		if (typeof value === 'string') return value;
		if (typeof value === 'number' && Number.isFinite(value)) return String(value);
		return '';
	}

	//----------* Case *----------//

	/** Upper-case the first character; the rest is left as written. */
	static capitalize(value: unknown): string {
		const text = this._text(value);
		return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
	}

	static kebabCase(value: unknown): string {
		return toWords(this._text(value))
			.map((word) => word.toLowerCase())
			.join('-');
	}

	static snakeCase(value: unknown): string {
		return toWords(this._text(value))
			.map((word) => word.toLowerCase())
			.join('_');
	}

	static pascalCase(value: unknown): string {
		return toWords(this._text(value))
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
			.join('');
	}

	//----------* Shape *----------//

	/** Cut to `length` characters (suffix included in the budget). Shorter input is returned as is. */
	static truncate(value: unknown, length: number, suffix: string = '…'): string {
		const text = this._text(value);
		if (!Number.isFinite(length) || length < 0) throw new RangeError('[StringAPI.truncate] "length" must be >= 0');
		if (text.length <= length) return text;
		if (length <= suffix.length) return text.slice(0, length);

		return text.slice(0, length - suffix.length) + suffix;
	}

	/**
	 * URL slug. Persian/Arabic letters are kept (a Persian title must not slug to an
	 * empty string); whitespace and separators collapse to `-`.
	 */
	static slugify(value: unknown, separator: string = '-'): string {
		const text = this.normalizePersianCharacters(this._text(value))
			.normalize('NFKC')
			.toLowerCase()
			.replace(new RegExp(ZWNJ, 'g'), ' ');

		return text
			.replace(/[^\p{L}\p{N}]+/gu, ' ')
			.trim()
			.replace(/\s+/g, separator);
	}

	/**
	 * Strip tags for display/excerpt use. **Not a sanitizer** — never feed the result to
	 * `innerHTML`; use a real sanitizer or text nodes for that.
	 */
	static stripHtml(value: unknown): string {
		return this.normalizeWhitespace(
			this._text(value)
				.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
				.replace(/<[^>]*>/g, ' '),
		);
	}

	/** Hide the middle of a value, keeping `start`/`end` characters visible. */
	static mask(value: unknown, start: number = 0, end: number = 0, maskChar: string = '*'): string {
		const text = this._text(value);
		if (start < 0 || end < 0) throw new RangeError('[StringAPI.mask] "start" and "end" must be >= 0');
		if (start + end >= text.length) return text;

		const hidden = maskChar.repeat(text.length - start - end);
		return text.slice(0, start) + hidden + (end ? text.slice(text.length - end) : '');
	}

	/** Left-pad a number with zeros (or `padChar`). */
	static padNumber(value: number | string, length: number, padChar: string = '0'): string {
		return String(value ?? '').padStart(length, padChar);
	}

	/** Escape a value for literal use inside a `RegExp`. */
	static escapeRegExp(value: unknown): string {
		return this._text(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	}

	/** Collapse every whitespace run to one space and trim. */
	static normalizeWhitespace(value: unknown): string {
		return this._text(value).replace(/\s+/g, ' ').trim();
	}

	/** `true` for a non-string, an empty string, or whitespace only. */
	static isEmpty(value: unknown): boolean {
		return this._text(value).trim() === '';
	}

	//----------* Persian text *----------//
	// `Convert` owns the digit/character tables; these delegate so there is one implementation.

	/** ASCII digits → Persian digits. */
	static toPersianDigits(value: string | number = ''): string {
		return Convert.enDigitToFa(value);
	}

	/** Persian (and Arabic-Indic) digits → ASCII digits. */
	static toEnglishDigits(value: string | number = ''): string {
		return Convert.faDigitToEn(Convert.arabicCharToFa(value));
	}

	/** Arabic letter/digit forms → their Persian equivalents. */
	static normalizePersianCharacters(value: string | number = ''): string {
		return Convert.arabicCharToFa(value);
	}

	/** Collapse repeated half spaces and drop the spaces around them. */
	static normalizeHalfSpace(value: unknown): string {
		return this._text(value)
			.replace(new RegExp(`[ \\t]*${ZWNJ}[ \\t]*`, 'g'), ZWNJ)
			.replace(new RegExp(`${ZWNJ}{2,}`, 'g'), ZWNJ);
	}
}

type Primitive = string | number | boolean | null | undefined;

type FilterOptions = {
	selectMethod?: 'AND' | 'OR';
	caseSensitive?: boolean;
	skipIfValueIsEmpty?: boolean;
	exactMatch?: boolean;
};

const compareValues = (
	itemValue: unknown,
	value: string | number,
	caseSensitive: boolean,
	exactMatch: boolean,
): boolean => {
	const rawTarget = String(value ?? '');
	const rawSource = itemValue === null || itemValue === undefined ? '' : String(itemValue);

	const target = caseSensitive ? rawTarget : rawTarget.toLowerCase();
	const source = caseSensitive ? rawSource : rawSource.toLowerCase();

	return exactMatch ? source === target : source.includes(target);
};

const isEmptyFilterValue = (value: string | number): boolean =>
	value === null || value === undefined || value === '' || (typeof value === 'number' && Number.isNaN(value));

export class ArrayAPI {
	/**
	 * Split an array into fixed-size chunks. The input is never mutated.
	 * @throws {RangeError} when `size` is not a positive integer — a non-positive size
	 * used to spin forever instead of failing.
	 */
	static chunk = <O>(array: readonly O[] = [], size: number = 1): O[][] => {
		if (!Number.isInteger(size) || size <= 0)
			throw new RangeError('[ArrayAPI.chunk] "size" must be a positive integer');

		const result: O[][] = [];

		for (let i = 0; i < array.length; i += size) {
			result.push(array.slice(i, i + size));
		}
		return result;
	};

	static findInObject = <O>(array: readonly O[] = [], property: string = '', value: Primitive = true): O | null =>
		array.find((item) => (item as Record<string, unknown>)[property] === value) ?? null;

	/**
	 * Filter a list of records by a `{ property: value }` map.
	 * `caseSensitive` (default `false`) compares as written; `skipIfValueIsEmpty` ignores
	 * empty criteria instead of matching everything.
	 * @throws {TypeError} for an unknown `selectMethod`.
	 */
	static filterByProperties = <O>(
		array: readonly O[] = [],
		properties: { [key: string]: string | number },
		options?: FilterOptions,
	): O[] => {
		const selectMethod = options?.selectMethod ?? 'OR';
		const caseSensitive = options?.caseSensitive ?? false;
		const skipIfValueIsEmpty = options?.skipIfValueIsEmpty ?? false;
		const exactMatch = options?.exactMatch ?? false;

		if (selectMethod !== 'AND' && selectMethod !== 'OR')
			throw new TypeError(`[ArrayAPI.filterByProperties] unknown selectMethod "${String(selectMethod)}"`);

		const criteria = Object.entries(properties ?? {}).filter(
			([, value]) => !(skipIfValueIsEmpty && isEmptyFilterValue(value)),
		);

		if (criteria.length === 0) return array.slice();

		return array.filter((rawItem) => {
			// The property names are runtime strings, so the generic item is read as an open record.
			const item = rawItem as Record<string, unknown>;

			const matches = (entry: [string, string | number]) =>
				compareValues(item[entry[0]], entry[1], caseSensitive, exactMatch);

			return selectMethod === 'OR' ? criteria.some(matches) : criteria.every(matches);
		});
	};

	/** Sort by a string property using Persian collation. Returns a new array. */
	static sortAlphabetically = <O>(list: readonly O[] = [], property: string = '', asc: boolean = true): O[] => {
		const collator = new Intl.Collator('fa', { numeric: true, sensitivity: 'variant' });

		return list
			.map((item, index) => ({ item, index }))
			.sort((current, next) => {
				const currentValue = String((current.item as Record<string, unknown>)[property] ?? '');
				const nextValue = String((next.item as Record<string, unknown>)[property] ?? '');

				const compared = collator.compare(currentValue, nextValue);
				// Index tie-break keeps equal keys in their original order on every engine.
				if (compared === 0) return current.index - next.index;

				return asc ? compared : -compared;
			})
			.map(({ item }) => item);
	};

	//----------* Uniqueness *----------//

	static unique = <O>(array: readonly O[] = []): O[] => Array.from(new Set(array));

	/** Keep the first item per key. */
	static uniqueBy = <O, K>(array: readonly O[] = [], selector: (item: O, index: number) => K): O[] => {
		const seen = new Set<K>();
		const result: O[] = [];

		array.forEach((item, index) => {
			const key = selector(item, index);
			if (seen.has(key)) return;
			seen.add(key);
			result.push(item);
		});

		return result;
	};

	//----------* Grouping *----------//

	static groupBy = <O, K extends string | number>(
		array: readonly O[] = [],
		selector: (item: O, index: number) => K,
	): Record<K, O[]> => {
		const result = {} as Record<K, O[]>;

		array.forEach((item, index) => {
			const key = selector(item, index);
			const bucket = result[key];
			if (bucket) bucket.push(item);
			else result[key] = [item];
		});

		return result;
	};

	/** Index by key. On a duplicate key the **last** item wins. */
	static keyBy = <O, K extends string | number>(
		array: readonly O[] = [],
		selector: (item: O, index: number) => K,
	): Record<K, O> => {
		const result = {} as Record<K, O>;
		array.forEach((item, index) => {
			result[selector(item, index)] = item;
		});
		return result;
	};

	static countBy = <O, K extends string | number>(
		array: readonly O[] = [],
		selector: (item: O, index: number) => K,
	): Record<K, number> => {
		const result = {} as Record<K, number>;
		array.forEach((item, index) => {
			const key = selector(item, index);
			result[key] = (result[key] ?? 0) + 1;
		});
		return result;
	};

	/** `[matching, notMatching]`. */
	static partition = <O>(array: readonly O[] = [], predicate: (item: O, index: number) => boolean): [O[], O[]] => {
		const pass: O[] = [];
		const fail: O[] = [];

		array.forEach((item, index) => {
			(predicate(item, index) ? pass : fail).push(item);
		});

		return [pass, fail];
	};

	//----------* Access *----------//

	/** Drop `null`/`undefined`/`false`/`0`/`''`/`NaN`. */
	static compact = <O>(array: readonly O[] = []): NonNullable<O>[] => array.filter(Boolean) as NonNullable<O>[];

	static first = <O>(array: readonly O[] = []): O | undefined => array[0];

	static last = <O>(array: readonly O[] = []): O | undefined => array[array.length - 1];

	//----------* Aggregation *----------//

	static sum = (array: readonly number[] = []): number => array.reduce((total, value) => total + (value || 0), 0);

	static sumBy = <O>(array: readonly O[] = [], selector: (item: O, index: number) => number): number =>
		array.reduce((total, item, index) => total + (selector(item, index) || 0), 0);

	/** `undefined` for an empty array — a numeric sentinel would be indistinguishable from data. */
	static minBy = <O>(array: readonly O[] = [], selector: (item: O, index: number) => number): O | undefined =>
		ArrayAPI._extremeBy(array, selector, -1);

	static maxBy = <O>(array: readonly O[] = [], selector: (item: O, index: number) => number): O | undefined =>
		ArrayAPI._extremeBy(array, selector, 1);

	private static _extremeBy = <O>(
		array: readonly O[],
		selector: (item: O, index: number) => number,
		direction: 1 | -1,
	): O | undefined => {
		let best: O | undefined;
		let bestScore = Number.NaN;

		array.forEach((item, index) => {
			const score = selector(item, index);
			if (Number.isNaN(score)) return;
			if (Number.isNaN(bestScore) || (direction === 1 ? score > bestScore : score < bestScore)) {
				best = item;
				bestScore = score;
			}
		});

		return best;
	};

	//----------* Set operations *----------//

	static difference = <O>(array: readonly O[] = [], exclude: readonly O[] = []): O[] => {
		const excluded = new Set(exclude);
		return array.filter((item) => !excluded.has(item));
	};

	static differenceBy = <O, K>(array: readonly O[] = [], exclude: readonly O[] = [], selector: (item: O) => K): O[] => {
		const excluded = new Set(exclude.map(selector));
		return array.filter((item) => !excluded.has(selector(item)));
	};

	static intersection = <O>(array: readonly O[] = [], other: readonly O[] = []): O[] => {
		const shared = new Set(other);
		return ArrayAPI.unique(array.filter((item) => shared.has(item)));
	};

	static intersectionBy = <O, K>(array: readonly O[] = [], other: readonly O[] = [], selector: (item: O) => K): O[] => {
		const shared = new Set(other.map(selector));
		return ArrayAPI.uniqueBy(
			array.filter((item) => shared.has(selector(item))),
			selector,
		);
	};

	//----------* Immutable edits *----------//

	/** Move an item between indexes. Out-of-range indexes return a plain copy. */
	static move = <O>(array: readonly O[] = [], from: number, to: number): O[] => {
		const result = array.slice();
		if (from < 0 || to < 0 || from >= result.length || to >= result.length) return result;

		const [moved] = result.splice(from, 1);
		if (moved !== undefined) result.splice(to, 0, moved);

		return result;
	};

	/** Add the value when absent, remove it when present. */
	static toggle = <O>(array: readonly O[] = [], value: O): O[] => {
		const index = array.indexOf(value);
		if (index === -1) return [...array, value];

		return [...array.slice(0, index), ...array.slice(index + 1)];
	};

	/** Replace the first item matching the key, or append it. */
	static upsert = <O, K>(array: readonly O[] = [], item: O, selector: (candidate: O) => K): O[] => {
		const key = selector(item);
		const index = array.findIndex((candidate) => selector(candidate) === key);

		if (index === -1) return [...array, item];

		const result = array.slice();
		result[index] = item;
		return result;
	};

	//----------* Generation *----------//

	/**
	 * Numeric range, `end` exclusive. A negative `step` walks backwards; the direction
	 * must match `start`/`end` or the range is empty.
	 * @throws {RangeError} when `step` is `0` or not finite.
	 */
	static range = (start: number, end?: number, step: number = 1): number[] => {
		const [from, to] = end === undefined ? [0, start] : [start, end];

		if (!Number.isFinite(step) || step === 0) throw new RangeError('[ArrayAPI.range] "step" must be a non-zero number');
		if (!Number.isFinite(from) || !Number.isFinite(to)) throw new RangeError('[ArrayAPI.range] bounds must be finite');

		const result: number[] = [];
		if (step > 0) for (let value = from; value < to; value += step) result.push(value);
		else for (let value = from; value > to; value += step) result.push(value);

		return result;
	};

	/** Pair up two arrays; the result is as long as the **longer** input. */
	static zip = <A, B>(first: readonly A[] = [], second: readonly B[] = []): [A | undefined, B | undefined][] => {
		const length = Math.max(first.length, second.length);
		const result: [A | undefined, B | undefined][] = [];

		for (let i = 0; i < length; i++) result.push([first[i], second[i]]);

		return result;
	};

	/** Fisher–Yates on a copy. `random` is injectable so a test can be deterministic. */
	static shuffle = <O>(array: readonly O[] = [], random: () => number = Math.random): O[] => {
		const result = array.slice();

		for (let i = result.length - 1; i > 0; i--) {
			const j = Math.floor(random() * (i + 1));
			const a = result[i] as O;
			const b = result[j] as O;
			result[i] = b;
			result[j] = a;
		}

		return result;
	};

	//----------* Sorting *----------//

	/** Sort by a computed key. Returns a new array; equal keys keep their input order. */
	static sortBy = <O>(array: readonly O[] = [], selector: (item: O) => string | number, asc: boolean = true): O[] =>
		array
			.map((item, index) => ({ item, index }))
			.sort((current, next) => {
				const currentKey = selector(current.item);
				const nextKey = selector(next.item);

				if (currentKey === nextKey) return current.index - next.index;

				const compared = currentKey > nextKey ? 1 : -1;
				return asc ? compared : -compared;
			})
			.map(({ item }) => item);
}

export namespace ObjectAPI {
	export type AnyObject = Record<string | number, unknown>;

	export type NestedPaths<T> = T extends object
		? {
				[K in keyof T]: K extends string
					? T[K] extends object
						? `${K}` | `${K}.${NestedPaths<T[K]>}`
						: `${K}`
					: never;
			}[keyof T]
		: never;

	export type PathValue<T, P extends string> = P extends `${infer K}.${infer Rest}`
		? K extends keyof T
			? Rest extends NestedPaths<T[K]>
				? PathValue<T[K], Rest>
				: never
			: never
		: P extends keyof T
			? T[P]
			: never;
}

/** Keys that reach `Object.prototype` through a runtime path string. */
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' &&
	value !== null &&
	!Array.isArray(value) &&
	!(value instanceof Date) &&
	!(value instanceof Map) &&
	!(value instanceof Set) &&
	!(value instanceof RegExp);

const assertSafePath = (segments: string[], method: string): void => {
	const unsafe = segments.find((segment) => FORBIDDEN_KEYS.has(segment));
	if (unsafe) throw new TypeError(`[ObjectAPI.${method}] refusing to walk the unsafe key "${unsafe}"`);
};

const splitPath = (path: string, method: string): string[] => {
	const segments = path.split('.').filter(Boolean);
	assertSafePath(segments, method);
	return segments;
};

export class ObjectAPI {
	/**
	 * @deprecated Iterates without collecting — use {@link ObjectAPI.forEach} (same behaviour,
	 * honest name) or {@link ObjectAPI.mapValues} when you want the mapped result.
	 */
	static map = <T extends ObjectAPI.AnyObject>(
		object: T,
		cb: (key: string, value: T[keyof T], index: number) => unknown,
	) => {
		this.forEach(object, cb);
	};

	static forEach = <T extends ObjectAPI.AnyObject>(
		object: T,
		cb: (key: string, value: T[keyof T], index: number) => unknown,
	): void => {
		Object.keys(object ?? {}).forEach((key, index) => cb(key, object[key] as T[keyof T], index));
	};

	static toArray = (
		object: ObjectAPI.AnyObject,
		keyProperty: string = 'key',
		valueProperty: string | null = 'value',
	) => {
		const result: ObjectAPI.AnyObject[] = [];
		this.forEach(object, (key, item) => {
			result.push(
				valueProperty
					? { [keyProperty]: key, [valueProperty]: item }
					: { [keyProperty]: key, ...(isPlainObject(item) ? item : {}) },
			);
		});
		return result;
	};

	/**
	 * Immutably merge `payload` into `state`, optionally at a dotted `scope`.
	 * A falsy-but-present payload (`0`, `''`, `false`) is merged like any other value;
	 * only `null`/`undefined` are a no-op.
	 * @throws {TypeError} when `scope` walks a prototype-polluting key.
	 */
	static overwrite = (state: ObjectAPI.AnyObject, payload: unknown, scope: string = ''): ObjectAPI.AnyObject => {
		if (payload === null || payload === undefined) return state;

		const patch = isPlainObject(payload) ? payload : {};
		if (!scope) return { ...state, ...patch };

		const [current, ...rest] = splitPath(scope, 'overwrite');
		if (!current) return { ...state, ...patch };

		const nextState = isPlainObject(state?.[current]) ? state[current] : {};
		return {
			...state,
			[current]: this.overwrite(nextState, payload, rest.join('.')),
		};
	};

	//----------* Path access *----------//

	/** Read a dotted path. Returns `fallback` (default `undefined`) when any segment is missing. */
	static get<T>(object: unknown, path: string): T | undefined;
	static get<T>(object: unknown, path: string, fallback: T): T;
	static get<T>(object: unknown, path: string, fallback?: T): T | undefined {
		const segments = splitPath(path, 'get');

		let current: unknown = object;
		for (const segment of segments) {
			if (current === null || current === undefined) return fallback;
			current = (current as Record<string, unknown>)[segment];
		}

		return (current as T | undefined) ?? fallback;
	}

	/** Immutably write a dotted path; missing levels are created as plain objects. */
	static set<T extends ObjectAPI.AnyObject>(object: T, path: string, value: unknown): T {
		const segments = splitPath(path, 'set');
		if (segments.length === 0) return object;

		const [head, ...rest] = segments as [string, ...string[]];
		const child =
			rest.length === 0 ? value : this.set((object?.[head] as ObjectAPI.AnyObject) ?? {}, rest.join('.'), value);

		return { ...object, [head]: child };
	}

	/** `true` when every segment of the path exists (an `undefined` **value** still counts as present). */
	static has(object: unknown, path: string): boolean {
		const segments = splitPath(path, 'has');

		let current: unknown = object;
		for (const segment of segments) {
			if (current === null || current === undefined || typeof current !== 'object') return false;
			if (!(segment in (current as object))) return false;
			current = (current as Record<string, unknown>)[segment];
		}

		return segments.length > 0;
	}

	//----------* Shape *----------//

	static pick<T extends object, K extends keyof T>(object: T, keys: readonly K[]): Pick<T, K> {
		const result = {} as Pick<T, K>;
		keys.forEach((key) => {
			if (object && key in object) result[key] = object[key];
		});
		return result;
	}

	static omit<T extends object, K extends keyof T>(object: T, keys: readonly K[]): Omit<T, K> {
		const excluded = new Set<PropertyKey>(keys as readonly PropertyKey[]);
		const result = {} as Record<PropertyKey, unknown>;

		Object.keys(object ?? {}).forEach((key) => {
			if (!excluded.has(key)) result[key] = (object as Record<string, unknown>)[key];
		});

		return result as Omit<T, K>;
	}

	static entries<T extends object>(object: T): [Extract<keyof T, string>, T[keyof T]][] {
		return Object.entries(object ?? {}) as [Extract<keyof T, string>, T[keyof T]][];
	}

	static fromEntries<V>(entries: readonly (readonly [string, V])[]): Record<string, V> {
		const result: Record<string, V> = {};
		entries.forEach(([key, value]) => {
			// A hostile key from parsed data must not reach `Object.prototype`.
			if (FORBIDDEN_KEYS.has(key)) return;
			result[key] = value;
		});
		return result;
	}

	static mapValues<T extends object, R>(object: T, cb: (value: T[keyof T], key: string) => R): Record<string, R> {
		const result: Record<string, R> = {};
		Object.keys(object ?? {}).forEach((key) => {
			result[key] = cb((object as Record<string, unknown>)[key] as T[keyof T], key);
		});
		return result;
	}

	static filterKeys<T extends object>(object: T, predicate: (key: string, value: T[keyof T]) => boolean): Partial<T> {
		const result = {} as Record<string, unknown>;
		Object.keys(object ?? {}).forEach((key) => {
			const value = (object as Record<string, unknown>)[key] as T[keyof T];
			if (predicate(key, value)) result[key] = value;
		});
		return result as Partial<T>;
	}

	/** `true` for `null`/`undefined`, `{}`, `[]`, `''`, an empty `Map`/`Set`. */
	static isEmpty(value: unknown): boolean {
		if (value === null || value === undefined) return true;
		if (typeof value === 'string' || Array.isArray(value)) return value.length === 0;
		if (value instanceof Map || value instanceof Set) return value.size === 0;
		if (typeof value === 'object') return Object.keys(value).length === 0;
		return false;
	}

	//----------* Deep operations *----------//

	/**
	 * Structural clone of plain objects, arrays, `Date`, `Map` and `Set`. Class instances,
	 * functions and other exotic values are copied by reference. Repeated and circular
	 * references are preserved.
	 */
	static deepClone<T>(value: T, seen: WeakMap<object, unknown> = new WeakMap()): T {
		if (typeof value !== 'object' || value === null) return value;

		const existing = seen.get(value);
		if (existing) return existing as T;

		if (value instanceof Date) return new Date(value.getTime()) as unknown as T;
		if (value instanceof RegExp) return new RegExp(value.source, value.flags) as unknown as T;

		if (Array.isArray(value)) {
			const clone: unknown[] = [];
			seen.set(value, clone);
			value.forEach((item, index) => {
				clone[index] = this.deepClone(item, seen);
			});
			return clone as unknown as T;
		}

		if (value instanceof Map) {
			const clone = new Map();
			seen.set(value, clone);
			value.forEach((item, key) => clone.set(this.deepClone(key, seen), this.deepClone(item, seen)));
			return clone as unknown as T;
		}

		if (value instanceof Set) {
			const clone = new Set();
			seen.set(value, clone);
			value.forEach((item) => clone.add(this.deepClone(item, seen)));
			return clone as unknown as T;
		}

		if (!isPlainObject(value)) return value;

		const clone: Record<string, unknown> = {};
		seen.set(value, clone);
		Object.keys(value).forEach((key) => {
			if (FORBIDDEN_KEYS.has(key)) return;
			clone[key] = this.deepClone((value as Record<string, unknown>)[key], seen);
		});

		return clone as T;
	}

	/**
	 * Deep-merge plain objects; `source` wins. Arrays are **replaced**, not concatenated —
	 * merging them element-wise has no single sensible contract.
	 */
	static deepMerge<T extends ObjectAPI.AnyObject, S extends ObjectAPI.AnyObject>(target: T, source: S): T & S {
		const result: Record<string, unknown> = { ...(target ?? {}) };

		Object.keys(source ?? {}).forEach((key) => {
			if (FORBIDDEN_KEYS.has(key)) return;

			const sourceValue = (source as Record<string, unknown>)[key];
			const targetValue = result[key];

			if (isPlainObject(targetValue) && isPlainObject(sourceValue)) {
				result[key] = this.deepMerge(targetValue, sourceValue);
				return;
			}

			result[key] = sourceValue;
		});

		return result as T & S;
	}

	/** Structural equality for plain data (objects, arrays, `Date`, `Map`, `Set`, primitives). */
	static isEqual(a: unknown, b: unknown): boolean {
		if (Object.is(a, b)) return true;
		if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;

		if (a instanceof Date || b instanceof Date)
			return a instanceof Date && b instanceof Date && a.getTime() === b.getTime();

		if (Array.isArray(a) || Array.isArray(b)) {
			if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
			return a.every((item, index) => this.isEqual(item, b[index]));
		}

		if (a instanceof Map || b instanceof Map) {
			if (!(a instanceof Map) || !(b instanceof Map) || a.size !== b.size) return false;
			for (const [key, value] of a) {
				if (!b.has(key) || !this.isEqual(value, b.get(key))) return false;
			}
			return true;
		}

		if (a instanceof Set || b instanceof Set) {
			if (!(a instanceof Set) || !(b instanceof Set) || a.size !== b.size) return false;
			for (const item of a) {
				if (!b.has(item)) return false;
			}
			return true;
		}

		const aKeys = Object.keys(a);
		const bKeys = Object.keys(b);
		if (aKeys.length !== bKeys.length) return false;

		return aKeys.every(
			(key) =>
				Object.hasOwn(b, key) && this.isEqual((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
		);
	}
}

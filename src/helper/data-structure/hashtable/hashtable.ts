type Entry<T> = { key: string; value: T };

/**
 * String-keyed hash table with separate chaining.
 *
 * `size` is the **bucket count** (the constructor argument), kept under that name for
 * compatibility; the number of stored entries is {@link HashTable.length}. `items` is the
 * bucket array — each slot is `null` or a chain of entries.
 */
export class HashTable<T = unknown> {
	size: number;
	items: (Entry<T>[] | null)[];

	constructor(size = 1000) {
		if (!Number.isInteger(size) || size <= 0)
			throw new RangeError('[HashTable] "size" must be a positive integer bucket count');

		this.size = size;
		this.items = Array<Entry<T>[] | null>(this.size).fill(null);
	}

	/**
	 * djb2-style positional hash. A plain char-code sum collided for every anagram
	 * (`"ab"`/`"ba"`), which made collisions the norm rather than the exception.
	 */
	hash = (key: string): number => {
		let hashedIndex = 5381;

		for (let i = 0; i < key.length; i++) {
			hashedIndex = (hashedIndex * 33) ^ key.charCodeAt(i);
		}

		return Math.abs(hashedIndex) % this.size;
	};

	/** Number of stored entries. */
	get length(): number {
		return this.items.reduce<number>((total, bucket) => total + (bucket ? bucket.length : 0), 0);
	}

	set = (key: string, value: T) => {
		const index = this.hash(key);
		const bucket = this.items[index];

		if (!bucket) {
			this.items[index] = [{ key, value }];
			return;
		}

		const existing = bucket.find((entry) => entry.key === key);
		if (existing) existing.value = value;
		else bucket.push({ key, value });
	};

	/** `null` when the key is absent — a stored `undefined` is returned as `undefined`. */
	get = (key: string): T | null | undefined => {
		const bucket = this.items[this.hash(key)];
		if (!bucket) return null;

		const entry = bucket.find((item) => item.key === key);
		return entry ? entry.value : null;
	};

	has = (key: string): boolean => {
		const bucket = this.items[this.hash(key)];
		return bucket ? bucket.some((entry) => entry.key === key) : false;
	};

	delete = (key: string): boolean => {
		const index = this.hash(key);
		const bucket = this.items[index];
		if (!bucket) return false;

		const position = bucket.findIndex((entry) => entry.key === key);
		if (position === -1) return false;

		bucket.splice(position, 1);
		if (bucket.length === 0) this.items[index] = null;

		return true;
	};

	clear = () => {
		this.items = Array<Entry<T>[] | null>(this.size).fill(null);
	};

	keys = (): string[] => this.entries().map((entry) => entry.key);

	entries = (): Entry<T>[] =>
		this.items.reduce<Entry<T>[]>((result, bucket) => (bucket ? result.concat(bucket) : result), []);

	toArray = (): T[] => this.entries().map((entry) => entry.value);

	isEmpty = (): boolean => this.length === 0;

	*[Symbol.iterator](): IterableIterator<Entry<T>> {
		for (const entry of this.entries()) yield entry;
	}
}

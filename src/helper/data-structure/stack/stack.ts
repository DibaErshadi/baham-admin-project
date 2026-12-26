/** LIFO stack. The constructor copies its input, so the caller's array is never mutated. */
export class Stack<T = unknown> {
	items: T[];

	constructor(initalValues: readonly T[] = []) {
		this.items = [...initalValues];
	}

	get size(): number {
		return this.items.length;
	}

	push = (value: T) => {
		this.items.push(value);
	};

	pop = (): T | undefined => {
		return this.items.pop();
	};

	/** Top of the stack without removing it. */
	peek = (): T | undefined => this.items[this.items.length - 1];

	isEmpty = (): boolean => this.items.length === 0;

	clear = () => {
		this.items = [];
	};

	has = (value: T): boolean => this.items.includes(value);

	/** Bottom-to-top copy — mutating it does not touch the stack. */
	toArray = (): T[] => [...this.items];

	/** Iterates top-to-bottom, the order `pop` would return. */
	*[Symbol.iterator](): IterableIterator<T> {
		for (let i = this.items.length - 1; i >= 0; i--) yield this.items[i] as T;
	}
}

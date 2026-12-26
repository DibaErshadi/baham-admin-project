/**
 * FIFO queue. `items` holds exactly the pending values, front first; the constructor copies
 * its input so the caller's array is never mutated.
 */
export class Queue<T = unknown> {
	items: T[];

	constructor(initialValues: readonly T[] = []) {
		this.items = [...initialValues];
	}

	get size(): number {
		return this.items.length;
	}

	enqueue = (value: T) => {
		this.items.push(value);
	};

	dequeue = (): T | undefined => {
		return this.items.shift();
	};

	/** Front of the queue without removing it. */
	peek = (): T | undefined => this.items[0];

	isEmpty = (): boolean => this.items.length === 0;

	clear = () => {
		this.items = [];
	};

	has = (value: T): boolean => this.items.includes(value);

	/** Front-to-back copy — mutating it does not touch the queue. */
	toArray = (): T[] => [...this.items];

	*[Symbol.iterator](): IterableIterator<T> {
		for (const item of this.items) yield item;
	}
}

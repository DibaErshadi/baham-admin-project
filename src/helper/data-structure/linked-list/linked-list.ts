type LinkedElement<T> = { value: T; next: LinkedElement<T> | null };

export class LinkedList<T = unknown> {
	// format:  [ {value1 , next1} ,  {value2: {value2 ,{value1 , next1} }, next2 }  ,  { ... }  ]

	head: LinkedElement<T> | null;
	tail: LinkedElement<T> | null;

	constructor(initialValues: readonly T[] = []) {
		this.head = null; // first element
		this.tail = null; // last element

		initialValues.forEach((value) => this.append(value));
	}

	append(value: T) {
		const newElement: LinkedElement<T> = { value: value, next: null };

		if (this.tail) {
			this.tail.next = newElement;
		}
		this.tail = newElement;

		if (!this.head) {
			this.head = newElement;
		}
	}

	prepend(value: T) {
		const newElement: LinkedElement<T> = { value: value, next: this.head };

		this.head = newElement;

		if (!this.tail) {
			this.tail = newElement;
		}
	}

	insertAfter(value: T, afterValue: T) {
		const existingElement = this.find(afterValue);

		if (existingElement) {
			const newElement: LinkedElement<T> = { value: value, next: existingElement.next };
			existingElement.next = newElement;

			// Inserting after the last element makes the new one the tail; without this the
			// list kept pointing at the old tail and every later `append` was lost.
			if (this.tail === existingElement) this.tail = newElement;
		}
	}

	find(value: T): LinkedElement<T> | undefined {
		if (!this.head) {
			return;
		}

		let currentElement: LinkedElement<T> | null = this.head;

		while (currentElement) {
			if (currentElement.value === value) {
				return currentElement;
			}

			currentElement = currentElement.next;
		}

		return;
	}

	delete(value: T) {
		if (!this.head) {
			return;
		}

		while (this.head && this.head.value === value) {
			this.head = this.head.next;
		}

		let currentElement = this.head;
		if (!currentElement) {
			this.tail = null;
			return;
		}

		while (currentElement.next) {
			if (currentElement.next.value === value) {
				currentElement.next = currentElement.next.next;
			} else {
				currentElement = currentElement.next;
			}
		}

		if (this.tail?.value === value) {
			this.tail = currentElement;
		}
	}

	/** Nodes, head to tail. */
	toArray(): LinkedElement<T>[] {
		const elements: LinkedElement<T>[] = [];

		let currentElement: LinkedElement<T> | null = this.head;

		while (currentElement) {
			elements.push(currentElement);
			currentElement = currentElement.next;
		}

		return elements;
	}

	/** Values, head to tail. */
	values(): T[] {
		return this.toArray().map((element) => element.value);
	}

	get size(): number {
		return this.toArray().length;
	}

	isEmpty(): boolean {
		return this.head === null;
	}

	has(value: T): boolean {
		return this.find(value) !== undefined;
	}

	clear() {
		this.head = null;
		this.tail = null;
	}

	*[Symbol.iterator](): IterableIterator<T> {
		let currentElement = this.head;
		while (currentElement) {
			yield currentElement.value;
			currentElement = currentElement.next;
		}
	}
}

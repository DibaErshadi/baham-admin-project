type ObserveType<T = unknown> = (data?: T) => unknown;

let instance: Observer | undefined;

/** Minimal pub/sub. Framework-agnostic: no DOM, no React. */
export class Observer<T = unknown> {
	observer: ObserveType<T>[];

	constructor() {
		this.observer = [];
	}

	/** Returns an unsubscribe handle, so a caller does not have to keep the reference itself. */
	subscribe(item: ObserveType<T>): () => void {
		this.observer.push(item);
		return () => this.unsubscribe(item);
	}

	unsubscribe(item: ObserveType<T>) {
		// `filter` returns a new array; the result used to be discarded, so nothing unsubscribed.
		this.observer = this.observer.filter((subscribe) => subscribe !== item);
	}

	/** Notifies a snapshot of the list, so unsubscribing inside a listener is safe. */
	notify(data?: T) {
		[...this.observer].forEach((item) => item(data));
	}

	clear() {
		this.observer = [];
	}

	get size(): number {
		return this.observer.length;
	}

	// Singleton design pattern
	static getInstance(): Observer {
		if (!instance) instance = new Observer();

		return instance;
	}
}

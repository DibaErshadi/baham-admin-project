/** A node of the AVL tree. `value` is `null` only for the root of an empty tree. */
export class AVLNode<T extends number | string> {
	value: T | null;
	left: AVLNode<T> | null;
	right: AVLNode<T> | null;

	constructor(value: T | null) {
		this.value = value;
		this.left = null;
		this.right = null;
	}

	get leftDepth(): number {
		if (!this.left) return 0;
		return this.left.depth + 1;
	}

	get rightDepth(): number {
		if (!this.right) return 0;
		return this.right.depth + 1;
	}

	get depth(): number {
		return Math.max(this.leftDepth, this.rightDepth);
	}

	get balanceFactor(): number {
		return this.leftDepth - this.rightDepth;
	}

	find = (value: T): AVLNode<T> | undefined => {
		if (this.value === value) {
			return this;
		}

		if (this.value !== null && this.value < value && this.right) {
			return this.right.find(value);
		}

		if (this.value !== null && this.value > value && this.left) {
			return this.left.find(value);
		}

		return undefined;
	};
}

const rotateRight = <T extends number | string>(node: AVLNode<T>): AVLNode<T> => {
	const pivot = node.left;
	if (!pivot) return node;

	node.left = pivot.right;
	pivot.right = node;

	return pivot;
};

const rotateLeft = <T extends number | string>(node: AVLNode<T>): AVLNode<T> => {
	const pivot = node.right;
	if (!pivot) return node;

	node.right = pivot.left;
	pivot.left = node;

	return pivot;
};

/** The four AVL cases. Rebalancing used to be stubbed out, so the tree degenerated to a list. */
const rebalance = <T extends number | string>(node: AVLNode<T>): AVLNode<T> => {
	if (node.balanceFactor > 1 && node.left) {
		if (node.left.balanceFactor < 0) node.left = rotateLeft(node.left);
		return rotateRight(node);
	}

	if (node.balanceFactor < -1 && node.right) {
		if (node.right.balanceFactor > 0) node.right = rotateRight(node.right);
		return rotateLeft(node);
	}

	return node;
};

const insert = <T extends number | string>(node: AVLNode<T> | null, value: T): AVLNode<T> => {
	if (!node) return new AVLNode<T>(value);

	if (node.value === null) {
		node.value = value;
		return node;
	}

	// Duplicates are ignored — a search tree stores a set of ordered values.
	if (value < node.value) node.left = insert(node.left, value);
	else if (value > node.value) node.right = insert(node.right, value);
	else return node;

	return rebalance(node);
};

export class AVLTree<T extends number | string = number> {
	root: AVLNode<T>;

	constructor(initialValues: readonly T[] = []) {
		this.root = new AVLNode<T>(null);
		initialValues.forEach((value) => this.add(value));
	}

	add = (value: T) => {
		this.root = insert(this.root, value);
	};

	find = (value: T) => {
		return this.root.find(value);
	};

	has = (value: T): boolean => this.find(value) !== undefined;

	isEmpty = (): boolean => this.root.value === null;

	clear = () => {
		this.root = new AVLNode<T>(null);
	};

	get size(): number {
		return this.toArray().length;
	}

	/** Height of the tree; `0` for an empty or single-node tree. */
	get depth(): number {
		return this.isEmpty() ? 0 : this.root.depth;
	}

	/** Sorted values (in-order traversal). */
	toArray = (): T[] => {
		const result: T[] = [];

		const walk = (node: AVLNode<T> | null) => {
			if (!node || node.value === null) return;
			walk(node.left);
			result.push(node.value);
			walk(node.right);
		};

		walk(this.root);
		return result;
	};

	*[Symbol.iterator](): IterableIterator<T> {
		for (const value of this.toArray()) yield value;
	}
}

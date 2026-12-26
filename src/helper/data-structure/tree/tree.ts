type AddResult = { node: TreeNode; index: number } | undefined;

/** A node of the path tree. Values are the `/`-separated segments of the added paths. */
export class TreeNode {
	children: TreeNode[];
	value: string;
	parent: TreeNode | null;

	constructor(value: string, parentNode: TreeNode | null = null) {
		this.children = [];
		this.value = value;
		this.parent = parentNode;
	}

	addNode = (value: string): AddResult => {
		const segments = value.split('/').filter(Boolean);

		if (segments.length === 0) return;

		const [head = '', ...rest] = segments;

		if (rest.length === 0) {
			const node = new TreeNode(head, this);
			this.children.push(node);
			return { node: node, index: this.children.length - 1 };
		}

		const existingChildNode = this.children.find((item) => item.value === head);

		if (existingChildNode) existingChildNode.addNode(rest.join('/'));
		else {
			const node = new TreeNode(head, this);
			node.addNode(rest.join('/'));
			this.children.push(node);
			return { node: node, index: this.children.length - 1 };
		}

		return;
	};

	removeNode = (value: string): void => {
		const segments = value.split('/').filter(Boolean);

		if (segments.length === 0) return;

		const [head = '', ...rest] = segments;

		if (rest.length === 0) {
			const existingNodeIndex = this.children.findIndex((item) => item.value === head);

			// `!index >= 0` was always true, so every removal threw regardless of the path.
			if (existingNodeIndex < 0) throw new Error(`[Tree] node "${head}" does not exist.`);

			this.children.splice(existingNodeIndex, 1);
			return;
		}

		const existingChildNode = this.children.find((item) => item.value === head);

		if (!existingChildNode) throw new Error(`[Tree] node "${head}" does not exist.`);

		existingChildNode.removeNode(rest.join('/'));
	};

	find = (value: string): TreeNode | undefined => {
		for (const item of this.children) {
			if (item.value === value) return item;
		}

		for (const item of this.children) {
			const nestedChildNode = item.find(value);

			if (nestedChildNode) return nestedChildNode;
		}

		return undefined;
	};

	/** This node and every descendant, depth first. */
	toArray = (): TreeNode[] => this.children.reduce<TreeNode[]>((all, child) => all.concat(child.toArray()), [this]);
}

export class Tree {
	root: TreeNode;

	constructor(rootValue: string) {
		this.root = new TreeNode(rootValue);
	}

	add = (path: string): AddResult => this.root.addNode(path);

	remove = (path: string): void => this.root.removeNode(path);

	find = (value: string): TreeNode | undefined => {
		if (this.root.value === value) return this.root;
		else return this.root.find(value);
	};

	has = (value: string): boolean => this.find(value) !== undefined;

	/** Node count including the root. */
	get size(): number {
		return this.root.toArray().length;
	}

	isEmpty = (): boolean => this.root.children.length === 0;

	clear = () => {
		this.root.children = [];
	};

	/** Depth-first values, root first. */
	toArray = (): string[] => this.root.toArray().map((node) => node.value);

	*[Symbol.iterator](): IterableIterator<TreeNode> {
		for (const node of this.root.toArray()) yield node;
	}
}

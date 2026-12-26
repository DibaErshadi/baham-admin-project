/** Directed graph with string ids. `node` holds values, `edge` holds the outgoing ids. */
export class Graph<T = unknown> {
	node: Record<string, T | undefined>;
	edge: Record<string, string[]>;

	constructor() {
		this.node = {};
		this.edge = {};
	}

	addNode = (id: string, value: T) => {
		this.node[id] = value;
	};

	addEdge = (startNode: string, endNode: string) => {
		const edges = this.edge[startNode];

		if (edges && edges.indexOf(endNode) === -1) {
			edges.push(endNode);
		} else if (!edges) {
			this.edge[startNode] = [endNode];
		}
	};

	removeEdge = (startNode: string, endNode: string) => {
		const edges = this.edge[startNode];
		if (!edges) return;

		const index = edges.indexOf(endNode);
		if (index !== -1) edges.splice(index, 1);
	};

	removeNode = (nodeId: string) => {
		// The key itself has to go: writing `undefined` left the id in `Object.keys`, so a
		// removed node still showed up in traversals and counts.
		Reflect.deleteProperty(this.node, nodeId);
		Reflect.deleteProperty(this.edge, nodeId);

		for (const edgeId in this.edge) {
			const edges = this.edge[edgeId];
			if (!edges) continue;

			// Every occurrence, not just the first one.
			for (let i = edges.length - 1; i >= 0; i--) {
				if (edges[i] === nodeId) edges.splice(i, 1);
			}
		}
	};

	hasNode = (nodeId: string): boolean => Object.hasOwn(this.node, nodeId);

	getNode = (nodeId: string): T | undefined => this.node[nodeId];

	/** Outgoing ids of a node; an empty list for an unknown node. */
	neighbors = (nodeId: string): string[] => [...(this.edge[nodeId] ?? [])];

	nodeIds = (): string[] => Object.keys(this.node);

	get size(): number {
		return this.nodeIds().length;
	}

	isEmpty = (): boolean => this.size === 0;

	clear = () => {
		this.node = {};
		this.edge = {};
	};

	/** Breadth-first ids reachable from `startNode`, including it. Cycle-safe. */
	bfs = (startNode: string): string[] => this._traverse(startNode, 'bfs');

	/** Depth-first ids reachable from `startNode`, including it. Cycle-safe. */
	dfs = (startNode: string): string[] => this._traverse(startNode, 'dfs');

	private _traverse = (startNode: string, mode: 'bfs' | 'dfs'): string[] => {
		if (!this.hasNode(startNode)) return [];

		const visited = new Set<string>([startNode]);
		const order: string[] = [];
		const pending: string[] = [startNode];

		while (pending.length) {
			const current = (mode === 'bfs' ? pending.shift() : pending.pop()) as string;
			order.push(current);

			const next = this.neighbors(current);
			(mode === 'bfs' ? next : next.reverse()).forEach((id) => {
				if (visited.has(id)) return;
				visited.add(id);
				pending.push(id);
			});
		}

		return order;
	};
}

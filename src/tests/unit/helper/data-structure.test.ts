import { describe, expect, it } from 'vitest';

import { AVLTree, Graph, HashTable, LinkedList, Queue, Stack, Tree } from '@/helper/data-structure';

describe('Stack', () => {
	// Regression: the constructor kept the caller's array and mutated it.
	it('copies its initial values', () => {
		const source = [1, 2];
		const stack = new Stack(source);

		stack.push(3);
		expect(source).toEqual([1, 2]);
		expect(stack.toArray()).toEqual([1, 2, 3]);
	});

	it('is LIFO', () => {
		const stack = new Stack<number>();
		stack.push(1);
		stack.push(2);

		expect(stack.pop()).toBe(2);
		expect(stack.peek()).toBe(1);
		expect(stack.size).toBe(1);
	});

	it('reports empty state and clears', () => {
		const stack = new Stack([1]);
		expect(stack.isEmpty()).toBe(false);

		stack.clear();
		expect(stack.isEmpty()).toBe(true);
		expect(stack.pop()).toBeUndefined();
		expect(stack.peek()).toBeUndefined();
	});

	it('exposes has, a defensive toArray and a top-down iterator', () => {
		const stack = new Stack([1, 2, 3]);

		expect(stack.has(2)).toBe(true);
		expect(stack.has(9)).toBe(false);
		expect([...stack]).toEqual([3, 2, 1]);

		stack.toArray().push(99);
		expect(stack.size).toBe(3);
	});
});

describe('Queue', () => {
	it('copies its initial values', () => {
		const source = [1];
		const queue = new Queue(source);

		queue.enqueue(2);
		expect(source).toEqual([1]);
	});

	it('is FIFO', () => {
		const queue = new Queue<number>();
		queue.enqueue(1);
		queue.enqueue(2);

		expect(queue.peek()).toBe(1);
		expect(queue.dequeue()).toBe(1);
		expect(queue.dequeue()).toBe(2);
		expect(queue.dequeue()).toBeUndefined();
	});

	it('reports size, empty state, membership and order', () => {
		const queue = new Queue([1, 2, 3]);

		expect(queue.size).toBe(3);
		expect(queue.isEmpty()).toBe(false);
		expect(queue.has(3)).toBe(true);
		expect([...queue]).toEqual([1, 2, 3]);

		queue.clear();
		expect(queue.isEmpty()).toBe(true);
	});
});

describe('HashTable', () => {
	it('stores and reads values', () => {
		const table = new HashTable<number>(16);
		table.set('a', 1);

		expect(table.get('a')).toBe(1);
		expect(table.get('missing')).toBeNull();
	});

	// Regression: a plain char-code sum collided for anagrams and silently overwrote.
	it('keeps colliding keys apart', () => {
		const table = new HashTable<string>(1);

		table.set('ab', 'first');
		table.set('ba', 'second');

		expect(table.get('ab')).toBe('first');
		expect(table.get('ba')).toBe('second');
		expect(table.length).toBe(2);
	});

	it('overwrites the same key rather than duplicating it', () => {
		const table = new HashTable<number>(4);
		table.set('a', 1);
		table.set('a', 2);

		expect(table.get('a')).toBe(2);
		expect(table.length).toBe(1);
	});

	it('supports has, delete, keys, entries and clear', () => {
		const table = new HashTable<number>(8);
		table.set('a', 1);
		table.set('b', 2);

		expect(table.has('a')).toBe(true);
		expect(table.delete('a')).toBe(true);
		expect(table.delete('a')).toBe(false);
		expect(table.keys()).toEqual(['b']);
		expect(table.toArray()).toEqual([2]);
		expect([...table]).toEqual([{ key: 'b', value: 2 }]);

		table.clear();
		expect(table.isEmpty()).toBe(true);
	});

	it('rejects a non-positive bucket count', () => {
		expect(() => new HashTable(0)).toThrow(RangeError);
	});
});

describe('LinkedList', () => {
	it('appends and prepends, tracking head and tail', () => {
		const list = new LinkedList<number>();
		list.append(2);
		list.prepend(1);
		list.append(3);

		expect(list.values()).toEqual([1, 2, 3]);
		expect(list.head?.value).toBe(1);
		expect(list.tail?.value).toBe(3);
	});

	it('seeds from initial values', () => {
		expect(new LinkedList([1, 2]).values()).toEqual([1, 2]);
	});

	// Regression: inserting after the tail left `tail` behind, so later appends were dropped.
	it('updates the tail when inserting after the last element', () => {
		const list = new LinkedList([1, 2]);
		list.insertAfter(3, 2);

		expect(list.tail?.value).toBe(3);

		list.append(4);
		expect(list.values()).toEqual([1, 2, 3, 4]);
	});

	it('inserts in the middle', () => {
		const list = new LinkedList([1, 3]);
		list.insertAfter(2, 1);

		expect(list.values()).toEqual([1, 2, 3]);
	});

	it('deletes every occurrence, including head and tail', () => {
		const list = new LinkedList([1, 2, 1, 3, 1]);
		list.delete(1);

		expect(list.values()).toEqual([2, 3]);
		expect(list.head?.value).toBe(2);
		expect(list.tail?.value).toBe(3);
	});

	it('empties out safely', () => {
		const list = new LinkedList([1]);
		list.delete(1);

		expect(list.isEmpty()).toBe(true);
		expect(list.head).toBeNull();
		expect(list.tail).toBeNull();
		expect(list.size).toBe(0);
	});

	it('finds, reports membership and iterates', () => {
		const list = new LinkedList(['a', 'b']);

		expect(list.find('b')?.value).toBe('b');
		expect(list.find('zz')).toBeUndefined();
		expect(list.has('a')).toBe(true);
		expect([...list]).toEqual(['a', 'b']);

		list.clear();
		expect(list.values()).toEqual([]);
	});
});

describe('Graph', () => {
	const build = () => {
		const graph = new Graph<string>();
		graph.addNode('a', 'A');
		graph.addNode('b', 'B');
		graph.addNode('c', 'C');
		graph.addEdge('a', 'b');
		graph.addEdge('a', 'c');
		graph.addEdge('b', 'c');
		return graph;
	};

	it('stores nodes and edges without duplicating an edge', () => {
		const graph = build();
		graph.addEdge('a', 'b');

		expect(graph.getNode('a')).toBe('A');
		expect(graph.neighbors('a')).toEqual(['b', 'c']);
		expect(graph.size).toBe(3);
	});

	// Regression: the node key stayed (as `undefined`) and only the first matching edge went.
	it('removes the node key and every inbound edge', () => {
		const graph = build();
		graph.addEdge('b', 'c');
		graph.removeNode('c');

		expect(graph.hasNode('c')).toBe(false);
		expect(graph.nodeIds()).toEqual(['a', 'b']);
		expect(graph.neighbors('a')).toEqual(['b']);
		expect(graph.neighbors('b')).toEqual([]);
	});

	it('removes a single edge', () => {
		const graph = build();
		graph.removeEdge('a', 'b');

		expect(graph.neighbors('a')).toEqual(['c']);
		expect(() => graph.removeEdge('zz', 'b')).not.toThrow();
	});

	it('traverses breadth and depth first, and survives cycles', () => {
		const graph = build();
		graph.addEdge('c', 'a');

		expect(graph.bfs('a')).toEqual(['a', 'b', 'c']);
		expect(graph.dfs('a')).toEqual(['a', 'b', 'c']);
		expect(graph.bfs('missing')).toEqual([]);
	});

	it('clears', () => {
		const graph = build();
		graph.clear();

		expect(graph.isEmpty()).toBe(true);
		expect(graph.neighbors('a')).toEqual([]);
	});
});

describe('Tree', () => {
	it('adds nested paths and finds by value', () => {
		const tree = new Tree('root');
		tree.add('a/b/c');

		expect(tree.find('root')?.value).toBe('root');
		expect(tree.find('c')?.value).toBe('c');
		expect(tree.find('zz')).toBeUndefined();
		expect(tree.has('b')).toBe(true);
	});

	it('reuses an existing branch', () => {
		const tree = new Tree('root');
		tree.add('a/b');
		tree.add('a/c');

		expect(tree.root.children).toHaveLength(1);
		expect(tree.toArray().sort()).toEqual(['a', 'b', 'c', 'root']);
	});

	// Regression: `!index >= 0` was always true, so every removal threw.
	it('removes an existing path instead of always throwing', () => {
		const tree = new Tree('root');
		tree.add('a/b');

		expect(() => tree.remove('a/b')).not.toThrow();
		expect(tree.find('b')).toBeUndefined();
		expect(tree.find('a')?.value).toBe('a');
	});

	it('throws for a path that does not exist', () => {
		const tree = new Tree('root');
		expect(() => tree.remove('zz')).toThrow();
		expect(() => tree.remove('zz/yy')).toThrow();
	});

	it('ignores an empty path and reports size', () => {
		const tree = new Tree('root');

		expect(tree.add('')).toBeUndefined();
		expect(tree.isEmpty()).toBe(true);
		expect(tree.size).toBe(1);

		tree.add('a');
		expect(tree.size).toBe(2);

		tree.clear();
		expect(tree.isEmpty()).toBe(true);
	});
});

describe('AVLTree', () => {
	it('stores values in sorted order', () => {
		const tree = new AVLTree<number>([5, 3, 8, 1]);

		expect(tree.toArray()).toEqual([1, 3, 5, 8]);
		expect(tree.find(3)?.value).toBe(3);
		expect(tree.has(8)).toBe(true);
		expect(tree.find(99)).toBeUndefined();
	});

	// Regression: the rotations were commented out, so ascending input built a linked list.
	it('stays balanced for ascending input', () => {
		const tree = new AVLTree<number>();
		for (let value = 1; value <= 15; value++) tree.add(value);

		expect(tree.size).toBe(15);
		expect(tree.toArray()).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
		// A degenerate list would be 14 deep; a balanced tree of 15 nodes is 3.
		expect(tree.depth).toBe(3);
	});

	it('stays balanced for descending input', () => {
		const tree = new AVLTree<number>();
		for (let value = 15; value >= 1; value--) tree.add(value);

		expect(tree.depth).toBe(3);
	});

	it('ignores duplicates', () => {
		const tree = new AVLTree<number>([1, 1, 2]);

		expect(tree.toArray()).toEqual([1, 2]);
	});

	it('supports strings, empties and clears', () => {
		const tree = new AVLTree<string>(['b', 'a']);
		expect([...tree]).toEqual(['a', 'b']);

		const empty = new AVLTree<number>();
		expect(empty.isEmpty()).toBe(true);
		expect(empty.size).toBe(0);
		expect(empty.depth).toBe(0);

		tree.clear();
		expect(tree.isEmpty()).toBe(true);
	});
});

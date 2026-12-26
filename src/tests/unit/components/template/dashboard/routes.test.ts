import { describe, expect, it } from 'vitest';

import type { Route } from '@/components/template/dashboard/routes';
import { filterRoutesByAccess, findRouteBranch, routes } from '@/components/template/dashboard/routes';

const tree: Route[] = [
	{ name: 'open', path: '/open', activePath: /^\/open$/ },
	{ name: 'gated', path: '/gated', activePath: /^\/gated$/, access: 'GATED' },
	{
		name: 'group',
		access: 'GROUP',
		subRoutes: [
			{ name: 'child-open', path: '/group/open', activePath: /^\/group\/open$/ },
			{ name: 'child-gated', path: '/group/gated', activePath: /^\/group\/gated$/, access: 'CHILD' },
		],
	},
	{
		name: 'branch-with-path',
		path: '/branch',
		activePath: /^\/branch$/,
		subRoutes: [{ name: 'branch-child', path: '/branch/child', activePath: /^\/branch\/child$/, access: 'CHILD' }],
	},
];

const grants =
	(...codes: string[]) =>
	(code?: string) =>
		!code || codes.includes(code);

const names = (items: Route[]) => items.map((route) => route.name);

describe('filterRoutesByAccess', () => {
	it('keeps ungated entries and drops the codes the user does not hold', () => {
		expect(names(filterRoutesByAccess(tree, grants()))).toEqual(['open', 'branch-with-path']);
	});

	it('prunes children independently of their parent', () => {
		const visible = filterRoutesByAccess(tree, grants('GROUP'));
		expect(names(visible)).toEqual(['open', 'group', 'branch-with-path']);
		expect(names(visible[1]?.subRoutes ?? [])).toEqual(['child-open']);
	});

	it('drops a pathless branch once every child is filtered out', () => {
		const pathless: Route[] = [{ name: 'group', subRoutes: [{ name: 'child', path: '/c', access: 'CHILD' }] }];
		expect(filterRoutesByAccess(pathless, grants())).toEqual([]);
	});

	it('keeps a branch that owns a path even with an emptied child list', () => {
		const visible = filterRoutesByAccess(tree, grants());
		expect(visible.at(-1)?.name).toBe('branch-with-path');
		expect(visible.at(-1)?.subRoutes).toEqual([]);
	});

	it('grants everything when the permission list is unresolved', () => {
		expect(names(filterRoutesByAccess(tree, () => true))).toEqual(names(tree));
	});
});

describe('findRouteBranch', () => {
	it('returns the leaf together with its ancestors, outermost first', () => {
		expect(names(findRouteBranch(tree, '/group/gated'))).toEqual(['group', 'child-gated']);
	});

	it('prefers the deepest match over the parent', () => {
		expect(names(findRouteBranch(tree, '/branch/child'))).toEqual(['branch-with-path', 'branch-child']);
	});

	it('falls back to an exact path when the entry declares no activePath', () => {
		expect(names(findRouteBranch([{ name: 'bare', path: '/bare' }], '/bare'))).toEqual(['bare']);
	});

	it('returns empty for a pathname no entry owns', () => {
		expect(findRouteBranch(tree, '/nowhere')).toEqual([]);
	});
});

describe('the live menu', () => {
	it('exposes every entry to a user with no permissions', () => {
		expect(filterRoutesByAccess(routes, grants())).toHaveLength(routes.length);
	});
});

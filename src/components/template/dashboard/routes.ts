import type { LucideIcon } from 'lucide-react';
import { CalendarDays } from 'lucide-react';

import * as paths from '@/lib/paths';

export type Route = {
	name: string;
	path?: string;
	activePath?: RegExp;
	icon?: LucideIcon;
	subRoutes?: Route[] | null;
	group?: string;
	// Backend permission code required to see this entry; omitted = always visible. Use the
	// module-level code, not a per-action one — this gates "is the section available".
	access?: string;
};

export const routes: Route[] = [
	{
		name: 'داشبورد',
		path: paths.dashboard(),
		activePath: /^((\/)|(\/dashboard\W{0,1}))$/,
		icon: CalendarDays,
	},
];

const matchesRoute = (route: Route, pathname: string): boolean =>
	route.activePath ? route.activePath.test(pathname) : route.path === pathname;

/**
 * The matched route plus its ancestors, outermost first; empty when the pathname owns no entry.
 *
 * Hiding a menu entry is not a gate — the URL can still be typed — so the template re-checks the
 * whole branch, not just the leaf: a child that carries no `access` of its own must still inherit
 * its parent's. Children are searched before the parent so the deepest match wins. An empty result
 * means "not a menu route", which is always allowed.
 */
export const findRouteBranch = (items: Route[], pathname: string): Route[] => {
	for (const route of items) {
		const branch = findRouteBranch(route.subRoutes ?? [], pathname);
		if (branch.length) return [route, ...branch];
		if (matchesRoute(route, pathname)) return [route];
	}

	return [];
};

/**
 * Drops the entries whose `access` code the user does not hold, at every depth.
 *
 * A pathless branch that loses all of its children is dropped too — keeping it would leave a
 * clickable row that expands into nothing. A branch that has its own path survives an emptied
 * child list. Pure and declared here rather than in `RouteMenu` so it stays testable.
 */
export const filterRoutesByAccess = (items: Route[], can: (code?: string) => boolean): Route[] =>
	items.reduce<Route[]>((visible, route) => {
		if (!can(route.access)) return visible;
		if (!(route.subRoutes ?? []).length) {
			visible.push(route);
			return visible;
		}

		const subRoutes = filterRoutesByAccess(route.subRoutes ?? [], can);
		if (!subRoutes.length && !route.path) return visible;

		visible.push({ ...route, subRoutes });
		return visible;
	}, []);

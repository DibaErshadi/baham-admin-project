import { describe, expect, it } from 'vitest';

import { routes } from '@/components/template/dashboard/routes';
import * as paths from '@/lib/paths';

const builders = Object.entries(paths);

describe('paths', () => {
	it('exports only zero-argument builders', () => {
		expect(builders.length).toBeGreaterThan(0);
		for (const [name, build] of builders) {
			expect(typeof build, name).toBe('function');
			expect(build.length, name).toBe(0);
		}
	});

	it('builds root-relative paths with no trailing slash', () => {
		for (const [name, build] of builders) {
			const path = build();
			expect(path.startsWith('/'), name).toBe(true);
			expect(path === '/' || !path.endsWith('/'), name).toBe(true);
		}
	});

	it('is stable across calls', () => {
		for (const [name, build] of builders) expect(build(), name).toBe(build());
	});

	it('never collides — every surface owns one path', () => {
		const built = builders.map(([, build]) => build());
		expect(new Set(built).size).toBe(built.length);
	});

	it('matches every menu entry against its own activePath', () => {
		for (const route of routes) {
			if (!route.path || !route.activePath) continue;
			expect(route.activePath.test(route.path), route.name).toBe(true);
		}
	});
});

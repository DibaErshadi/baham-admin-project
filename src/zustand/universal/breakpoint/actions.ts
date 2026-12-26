import type { CreateStoreApi } from '../../create-store';
import type { Breakpoint, InitState } from './index';

const getBreakpointsFromCSS = (): Record<Breakpoint, number> => {
	const defaults: Record<Breakpoint, number> = { xs: 460, sm: 620, md: 768, lg: 1024, xl: 1280, '2xl': 1520 };
	if (typeof window === 'undefined') return defaults;

	const styles = getComputedStyle(document.documentElement);
	const keys: Breakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
	const resolved = { ...defaults };

	for (const key of keys) {
		const value = styles.getPropertyValue(`--breakpoint-${key}`).trim();
		const parsed = Number.parseInt(value, 10);
		if (!Number.isNaN(parsed)) resolved[key] = parsed;
	}

	return resolved;
};

let isInitialized = false;
let cleanupFn: (() => void) | null = null;

export const createActions = (api: CreateStoreApi<InitState>) => {
	const { setState } = api;

	const initialize = () => {
		if (isInitialized || typeof window === 'undefined') return;
		isInitialized = true;

		const bp = getBreakpointsFromCSS();

		// Ranges align 1:1 with Tailwind mobile-first variants (`md:` starts at 768px, `lg:` at 1024px, etc.).
		const queries: Record<Breakpoint, MediaQueryList> = {
			xs: window.matchMedia(`(max-width: ${bp.sm - 1}px)`),
			sm: window.matchMedia(`(min-width: ${bp.sm}px) and (max-width: ${bp.md - 1}px)`),
			md: window.matchMedia(`(min-width: ${bp.md}px) and (max-width: ${bp.lg - 1}px)`),
			lg: window.matchMedia(`(min-width: ${bp.lg}px) and (max-width: ${bp.xl - 1}px)`),
			xl: window.matchMedia(`(min-width: ${bp.xl}px) and (max-width: ${bp['2xl'] - 1}px)`),
			'2xl': window.matchMedia(`(min-width: ${bp['2xl']}px)`),
		};

		const updateBreakpoint = () => {
			let current: Breakpoint = '2xl';

			if (queries.xs.matches) current = 'xs';
			else if (queries.sm.matches) current = 'sm';
			else if (queries.md.matches) current = 'md';
			else if (queries.lg.matches) current = 'lg';
			else if (queries.xl.matches) current = 'xl';

			setState({
				breakpoint: current,
				isMobile: current === 'xs' || current === 'sm',
				isTablet: current === 'md',
				isDesktop: current === 'lg' || current === 'xl' || current === '2xl',
			});
		};

		Object.values(queries).forEach((mq) => mq.addEventListener('change', updateBreakpoint));
		updateBreakpoint();

		cleanupFn = () => {
			Object.values(queries).forEach((mq) => mq.removeEventListener('change', updateBreakpoint));
		};
	};

	const destroy = () => {
		cleanupFn?.();
		cleanupFn = null;
		isInitialized = false;
	};

	return { initialize, destroy };
};

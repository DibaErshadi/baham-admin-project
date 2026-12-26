// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { useAnchoredPosition } from '@/hooks';

/**
 * `useAnchoredPosition` replaced five hand-rolled positioners that each flipped and clamped
 * differently, so the rules they now share are pinned here — including the one that made the old
 * secondary-select flip fail: a flipped surface must anchor by an edge and never emit a `transform`,
 * because framer owns that property on every animated surface in this repo.
 */
describe('useAnchoredPosition', () => {
	const VIEWPORT_WIDTH = 1000;
	const VIEWPORT_HEIGHT = 800;

	const setViewport = () => {
		Object.defineProperty(document.documentElement, 'clientWidth', { value: VIEWPORT_WIDTH, configurable: true });
		Object.defineProperty(document.documentElement, 'clientHeight', { value: VIEWPORT_HEIGHT, configurable: true });
	};

	const makeTrigger = (rect: { top: number; left: number; width: number; height: number }) => {
		const el = document.createElement('button');
		el.getBoundingClientRect = () =>
			({
				top: rect.top,
				left: rect.left,
				width: rect.width,
				height: rect.height,
				bottom: rect.top + rect.height,
				right: rect.left + rect.width,
				x: rect.left,
				y: rect.top,
				toJSON: () => ({}),
			}) as DOMRect;
		document.body.append(el);
		return el;
	};

	const makeSurface = (width: number, height: number) => {
		const el = document.createElement('div');
		Object.defineProperty(el, 'offsetWidth', { value: width, configurable: true });
		Object.defineProperty(el, 'offsetHeight', { value: height, configurable: true });
		document.body.append(el);
		return el;
	};

	const position = (
		options: Omit<Parameters<typeof useAnchoredPosition>[0], 'surfaceRef' | 'triggerRef'>,
		surface: HTMLElement,
		trigger: HTMLElement,
	) => {
		const { result } = renderHook(() => {
			const hook = useAnchoredPosition<HTMLDivElement, HTMLButtonElement>({
				...options,
				surfaceRef: { current: surface as HTMLDivElement },
				triggerRef: { current: trigger as HTMLButtonElement },
			});
			return hook;
		});
		act(() => result.current.update());
		return result;
	};

	beforeEach(setViewport);
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('anchors below the trigger and aligns the requested edge', () => {
		const trigger = makeTrigger({ top: 100, left: 200, width: 160, height: 40 });
		const surface = makeSurface(176, 120);

		const result = position({ open: true, placement: 'bottom-right', width: 176, gap: 6 }, surface, trigger);

		expect(result.current.side).toBe('bottom');
		expect(result.current.style.top).toBe(146); // trigger bottom + gap
		expect(result.current.style.left).toBe(184); // trigger right - surface width
		expect(result.current.style.bottom).toBeUndefined();
	});

	it('flips to the opposite side when the preferred one cannot hold the surface', () => {
		const trigger = makeTrigger({ top: 740, left: 200, width: 160, height: 40 });
		const surface = makeSurface(160, 300);

		const result = position({ open: true, placement: 'bottom-left', gap: 4 }, surface, trigger);

		expect(result.current.side).toBe('top');
		// Anchored by its own bottom edge — never by a transform, which framer would overwrite.
		expect(result.current.style.bottom).toBe(VIEWPORT_HEIGHT - 740 + 4);
		expect(result.current.style.top).toBeUndefined();
		expect(result.current.style.transform).toBeUndefined();
		expect(result.current.style.transformOrigin).toBe('left bottom');
	});

	it('honours flip: false, which is what keeps the profile menu pixel-identical', () => {
		const trigger = makeTrigger({ top: 740, left: 200, width: 160, height: 40 });
		const surface = makeSurface(160, 300);

		const result = position({ open: true, placement: 'bottom-left', flip: false }, surface, trigger);

		expect(result.current.side).toBe('bottom');
	});

	it('clamps the cross axis into the viewport', () => {
		const trigger = makeTrigger({ top: 100, left: 960, width: 30, height: 30 });
		const surface = makeSurface(200, 120);

		const result = position({ open: true, placement: 'bottom-left', viewportPadding: 8 }, surface, trigger);

		expect(result.current.style.left).toBe(VIEWPORT_WIDTH - 200 - 8);
	});

	it('matches the trigger width and caps the height to the space on the resolved side', () => {
		const trigger = makeTrigger({ top: 600, left: 100, width: 240, height: 40 });
		const surface = makeSurface(999, 400);

		// `flip: false` isolates the cap: the surface stays below with only 148px of room left.
		const result = position(
			{
				open: true,
				placement: 'bottom-left',
				width: 'trigger',
				maxHeight: 220,
				gap: 4,
				viewportPadding: 8,
				flip: false,
			},
			surface,
			trigger,
		);

		expect(result.current.style.width).toBe(240);
		expect(result.current.side).toBe('bottom');
		expect(result.current.style.maxHeight).toBe(VIEWPORT_HEIGHT - 640 - 4 - 8);
	});

	it('flips up when the space below cannot hold maxHeight, as the selects always did', () => {
		const trigger = makeTrigger({ top: 600, left: 100, width: 240, height: 40 });
		const surface = makeSurface(999, 400);

		const result = position(
			{ open: true, placement: 'bottom-left', width: 'trigger', maxHeight: 220, gap: 4, viewportPadding: 8 },
			surface,
			trigger,
		);

		expect(result.current.side).toBe('top');
		expect(result.current.style.maxHeight).toBe(220);
	});

	it('hides the surface until it has been measured', () => {
		const trigger = makeTrigger({ top: 100, left: 100, width: 100, height: 30 });
		const { result } = renderHook(() =>
			useAnchoredPosition<HTMLDivElement, HTMLButtonElement>({
				open: true,
				surfaceRef: { current: null },
				triggerRef: { current: trigger as HTMLButtonElement },
			}),
		);

		expect(result.current.isPositioned).toBe(false);
		expect(result.current.style.visibility).toBe('hidden');
	});

	it('runs without a ResizeObserver, which jsdom does not provide', () => {
		expect(typeof ResizeObserver).toBe('undefined');

		const trigger = makeTrigger({ top: 100, left: 100, width: 100, height: 30 });
		const surface = makeSurface(120, 80);

		expect(() => position({ open: true }, surface, trigger)).not.toThrow();
	});
});

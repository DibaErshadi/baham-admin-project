// @vitest-environment jsdom

import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useOverlay } from '@/hooks';

/**
 * `useOverlay` replaced eight hand-rolled copies of this behaviour, so the contract it consolidated is
 * pinned here: what counts as "outside", that a nested surface restores the outer scroll lock rather
 * than releasing it, and that focus is both moved in and handed back.
 */
describe('useOverlay', () => {
	const mount = (surface: HTMLElement, trigger?: HTMLElement) => {
		document.body.append(surface);
		if (trigger) document.body.append(trigger);
	};

	afterEach(() => {
		document.body.innerHTML = '';
		document.body.style.overflow = '';
	});

	const press = (target: Node) =>
		act(() => {
			// jsdom has no `PointerEvent` constructor; the hook only reads `event.target`.
			target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
		});

	const escape = () =>
		act(() => {
			document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		});

	it('treats both the surface and the trigger as inside, and everything else as outside', () => {
		const surface = document.createElement('div');
		const trigger = document.createElement('button');
		const outside = document.createElement('div');
		mount(surface, trigger);
		document.body.append(outside);

		const onClose = vi.fn();
		const { result } = renderHook(() => useOverlay({ open: true, onClose }));
		act(() => {
			result.current.surfaceRef.current = surface;
			result.current.triggerRef.current = trigger;
		});

		press(surface);
		expect(onClose).not.toHaveBeenCalled();
		press(trigger);
		expect(onClose).not.toHaveBeenCalled();

		press(outside);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('closes on Escape, and does nothing at all while closed or disabled', () => {
		const onClose = vi.fn();
		const { rerender } = renderHook(
			(props: { open: boolean; disabled?: boolean }) => useOverlay({ ...props, onClose }),
			{
				initialProps: { open: false } as { open: boolean; disabled?: boolean },
			},
		);

		escape();
		expect(onClose).not.toHaveBeenCalled();

		rerender({ open: true, disabled: true });
		escape();
		expect(onClose).not.toHaveBeenCalled();

		rerender({ open: true, disabled: false });
		escape();
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('honours the closeOnOutside / closeOnEscape opt-outs independently', () => {
		const onClose = vi.fn();
		const outside = document.createElement('div');
		document.body.append(outside);

		renderHook(() => useOverlay({ open: true, onClose, closeOnOutside: false }));
		press(outside);
		expect(onClose).not.toHaveBeenCalled();
		escape();
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it('restores the previous overflow so a nested surface does not release the outer lock', () => {
		const outer = renderHook(() => useOverlay({ open: true, lockScroll: true }));
		expect(document.body.style.overflow).toBe('hidden');

		// A select opened inside a modal: closing it must leave the modal's own lock in place.
		const inner = renderHook(() => useOverlay({ open: true, lockScroll: true }));
		inner.unmount();
		expect(document.body.style.overflow).toBe('hidden');

		outer.unmount();
		expect(document.body.style.overflow).toBe('');
	});

	it('moves focus into the surface and hands it back to whatever was focused before', async () => {
		const trigger = document.createElement('button');
		const surface = document.createElement('div');
		const inner = document.createElement('button');
		surface.append(inner);
		mount(surface, trigger);
		trigger.focus();
		expect(document.activeElement).toBe(trigger);

		const { result, unmount } = renderHook(() => useOverlay({ open: true, trapFocus: true }));
		act(() => {
			result.current.surfaceRef.current = surface;
		});

		// The focus move is one animation frame late, so the effect has to be flushed.
		await act(async () => {
			await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
		});
		expect(document.activeElement).toBe(inner);

		unmount();
		expect(document.activeElement).toBe(trigger);
	});

	it('cycles Tab and Shift+Tab between the first and last focusable child', () => {
		const surface = document.createElement('div');
		const first = document.createElement('button');
		const last = document.createElement('button');
		surface.append(first, last);
		mount(surface);

		const { result } = renderHook(() => useOverlay({ open: true, trapFocus: true, autoFocus: false }));
		act(() => {
			result.current.surfaceRef.current = surface;
		});

		const tab = (shiftKey: boolean) => {
			const preventDefault = vi.fn();
			result.current.surfaceProps.onKeyDown({ key: 'Tab', shiftKey, preventDefault } as never);
			return preventDefault;
		};

		last.focus();
		expect(tab(false)).toHaveBeenCalled();
		expect(document.activeElement).toBe(first);

		first.focus();
		expect(tab(true)).toHaveBeenCalled();
		expect(document.activeElement).toBe(last);
	});
});

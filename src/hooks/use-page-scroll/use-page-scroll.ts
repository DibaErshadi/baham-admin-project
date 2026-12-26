'use client';

import { useEffect, useState } from 'react';

interface UsePageScrollReturn {
	scrollTop: number;
	progress: number;
}

/**
 * Page scroll position and 0→1 progress.
 *
 * The app declares `overflow-y: auto` on both `html` and `body`, so the scrolling box is
 * `body` — not the document — and `window.scrollY` stays 0. The scroller is resolved at read
 * time so either layout works, and the listener is registered in the capture phase because a
 * scroll event on an inner box never bubbles to `window`.
 */
function usePageScroll(): UsePageScrollReturn {
	const [state, setState] = useState<UsePageScrollReturn>({ scrollTop: 0, progress: 0 });

	useEffect(() => {
		let frame = 0;

		const resolveScroller = (): HTMLElement => {
			const body = document.body;
			return body.scrollHeight > body.clientHeight ? body : document.documentElement;
		};

		const read = () => {
			frame = 0;

			const scroller = resolveScroller();
			const scrollTop = scroller.scrollTop;
			const total = scroller.scrollHeight - scroller.clientHeight;

			setState({ scrollTop, progress: total > 0 ? Math.min(1, scrollTop / total) : 0 });
		};

		const scheduleRead = () => {
			if (frame) return;
			frame = requestAnimationFrame(read);
		};

		read();
		globalThis.addEventListener('scroll', scheduleRead, { passive: true, capture: true });
		globalThis.addEventListener('resize', scheduleRead, { passive: true });

		return () => {
			if (frame) cancelAnimationFrame(frame);
			globalThis.removeEventListener('scroll', scheduleRead, { capture: true });
			globalThis.removeEventListener('resize', scheduleRead);
		};
	}, []);

	return state;
}

export type { UsePageScrollReturn };
export { usePageScroll };

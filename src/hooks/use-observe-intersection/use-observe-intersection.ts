'use client';

import { useEffect, useState } from 'react';

type UseObserveIntersectionReturn = IntersectionObserverEntry | null;

/** Latest `IntersectionObserverEntry` for the referenced element, or `null` before the first report. */
function useObserveIntersection(
	ref: React.RefObject<Element | null>,
	options: IntersectionObserverInit = { threshold: 0.5 },
): UseObserveIntersectionReturn {
	const [entry, setEntry] = useState<IntersectionObserverEntry | null>(null);

	const { root = null, rootMargin, threshold } = options;
	// `options` is an inline object and `threshold` is often an inline array, so neither has an identity
	// worth depending on — comparing them by reference tore the observer down and rebuilt it on every
	// render of the consumer. The serialized pair is stable; `root` is a node, compared by identity.
	const optionsKey = JSON.stringify({ rootMargin, threshold });

	useEffect(() => {
		const node = ref.current;
		if (!node) return;

		const observer = new IntersectionObserver(([first]) => setEntry(first ?? null), {
			root,
			rootMargin,
			threshold,
		});

		observer.observe(node);

		return () => observer.disconnect();
	}, [ref, root, optionsKey]);

	return entry;
}

export type { UseObserveIntersectionReturn };
export { useObserveIntersection };

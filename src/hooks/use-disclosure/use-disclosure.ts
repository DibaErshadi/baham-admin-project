'use client';

import { useCallback, useMemo, useState } from 'react';

interface UseDisclosureReturn {
	isOpen: boolean;
	open: () => void;
	close: () => void;
	toggle: () => void;
	setOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

/**
 * Open/closed state for a floating surface, with stable handler identities.
 *
 * The pairing to know: this owns *whether* the surface is open, `useOverlay` owns what happens while
 * it is — `useDisclosure().close` is what you hand to `useOverlay`'s `onClose`.
 */
function useDisclosure(initial = false): UseDisclosureReturn {
	const [isOpen, setOpen] = useState(initial);

	const open = useCallback(() => setOpen(true), []);
	const close = useCallback(() => setOpen(false), []);
	const toggle = useCallback(() => setOpen((current) => !current), []);

	return useMemo(() => ({ isOpen, open, close, toggle, setOpen }), [isOpen, open, close, toggle]);
}

export type { UseDisclosureReturn };
export { useDisclosure };

'use client';

import { useSyncExternalStore } from 'react';

// The store never changes, so the subscription is a no-op — `useSyncExternalStore` is used purely for
// its server/client snapshot split, which is the hydration-safe way to answer "are we on the client".
const subscribe = () => () => {};
const getSnapshot = () => true;
const getServerSnapshot = () => false;

/**
 * `false` on the server and through hydration, `true` afterwards.
 *
 * Cheaper and safer than `useState(false)` + `useEffect`: React commits the client snapshot as part of
 * hydration rather than as a second pass, so nothing flashes.
 */
function useIsMounted(): boolean {
	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export { useIsMounted };

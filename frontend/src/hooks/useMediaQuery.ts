import { useSyncExternalStore } from 'react';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Below 768px: phones. Tables become cards and dialogs become bottom sheets. */
export const useIsMobile = () => useMediaQuery('(max-width: 767px)');

/** Below 1024px: the sidebar becomes a drawer. */
export const useIsCompact = () => useMediaQuery('(max-width: 1023px)');

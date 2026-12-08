import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Opens a create dialog when the page is reached with ?new=1 (from dashboard quick actions),
 * then removes the parameter so a refresh does not reopen it.
 */
export function useOpenOnParam(open: () => void, allowed: boolean) {
  const [params, setParams] = useSearchParams();
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    if (params.get('new') !== '1') return;
    if (allowed) openRef.current();
    setParams(
      (current) => {
        const copy = new URLSearchParams(current);
        copy.delete('new');
        return copy;
      },
      { replace: true },
    );
  }, [params, setParams, allowed]);
}

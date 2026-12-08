import { useCallback, useState } from 'react';

/** State persisted in localStorage. Only for UI preferences, never for anything sensitive. */
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored === null ? initialValue : (JSON.parse(stored) as T);
    } catch {
      return initialValue;
    }
  });

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved = next instanceof Function ? next(previous) : next;
        try {
          window.localStorage.setItem(key, JSON.stringify(resolved));
        } catch {
          // Storage can be full or disabled; the preference then lasts for this visit only.
        }
        return resolved;
      });
    },
    [key],
  );

  return [value, update] as const;
}

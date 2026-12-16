import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Load state for one async resource.
 * - `loading`: first load, nothing to show yet.
 * - `error`: the first load failed; there is no data.
 * - `ready`: data is loaded (it may be an empty list; callers decide "empty").
 * A refresh keeps the last data: `refreshing` while it runs, and `stale`
 * plus `error` if it fails, so a failed refresh never blanks the screen.
 */
export interface Resource<T> {
  status: 'loading' | 'error' | 'ready';
  data: T | undefined;
  error: string | null;
  refreshing: boolean;
  stale: boolean;
  reload: () => Promise<void>;
}

const message = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === 'string' ? e : 'Something went wrong';

export const useResource = <T>(
  load: (() => Promise<T>) | null,
  deps: unknown[],
  /** Subscribe to changes that should trigger a quiet refresh. */
  subscribe?: (refresh: () => void) => () => void,
): Resource<T> => {
  const [state, setState] = useState<Omit<Resource<T>, 'reload'>>({
    status: 'loading',
    data: undefined,
    error: null,
    refreshing: false,
    stale: false,
  });
  const loadRef = useRef(load);
  loadRef.current = load;
  const run = useRef(0);

  const reload = useCallback(async () => {
    const fn = loadRef.current;
    if (!fn) {
      return;
    }
    const id = ++run.current;
    setState(s => (s.data === undefined ? { ...s, status: 'loading', error: null } : { ...s, refreshing: true }));
    try {
      const data = await fn();
      if (id === run.current) {
        setState({ status: 'ready', data, error: null, refreshing: false, stale: false });
      }
    } catch (e) {
      if (id === run.current) {
        setState(s =>
          s.data === undefined
            ? { status: 'error', data: undefined, error: message(e), refreshing: false, stale: false }
            : { ...s, error: message(e), refreshing: false, stale: true },
        );
      }
    }
  }, []);

  useEffect(() => {
    // New inputs: forget the old data so it is never shown for the wrong thing.
    run.current++;
    setState({ status: 'loading', data: undefined, error: null, refreshing: false, stale: false });
    reload();
    // Callers pass the inputs that matter as `deps`.
  }, deps);

  useEffect(() => (subscribe ? subscribe(() => reload()) : undefined), [subscribe, reload]);

  return { ...state, reload };
};

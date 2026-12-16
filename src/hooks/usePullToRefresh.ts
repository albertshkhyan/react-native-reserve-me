import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Spinner state for a pull-to-refresh control, true only while a refresh the
 * user pulled for is running. Background refreshes (change events, focus)
 * must not drive the control: on iOS, a UIRefreshControl that starts
 * refreshing while its screen is off-screen can leave the content pushed
 * out of view.
 */
export const usePullToRefresh = (reload: () => Promise<unknown> | unknown) => {
  const [refreshing, setRefreshing] = useState(false);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await reload();
    } finally {
      if (mounted.current) {
        setRefreshing(false);
      }
    }
  }, [reload]);
  return { refreshing, onRefresh };
};

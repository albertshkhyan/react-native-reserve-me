import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSessionUser } from '@features/session';
import { layoutStats, LayoutStats } from '@features/layout-engine';
import {
  changeFeed,
  layoutRepository,
  readiness,
  ReadinessItem,
  restaurantRepository,
  Restaurant,
} from '@features/restaurants';

export interface RestaurantSummary {
  restaurant: Restaurant;
  stats: LayoutStats;
  readiness: ReadinessItem[];
}

interface AdminContextValue {
  /** First load in progress; nothing to show yet. */
  loading: boolean;
  /** The last load failed. With `stale`, the items are from an earlier load. */
  error: string | null;
  stale: boolean;
  refreshing: boolean;
  /** True once a load succeeded; until then an empty list means "unknown", not "none". */
  loaded: boolean;
  items: RestaurantSummary[];
  active: RestaurantSummary | null;
  setActiveId: (id: string) => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AdminContextValue | null>(null);

const EMPTY_STATS: LayoutStats = { tables: 0, seats: 0, reservableTables: 0, objects: 0 };

/** Restaurants the signed-in owner can manage, with layout totals and setup progress. */
export const AdminProvider = ({ children }: { children: React.ReactNode }) => {
  const user = useSessionUser();
  const [items, setItems] = useState<RestaurantSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const run = useRef(0);

  const refresh = useCallback(async () => {
    if (!user) {
      return;
    }
    const id = ++run.current;
    setRefreshing(true);
    try {
      const list = await restaurantRepository.list(user);
      const summaries = await Promise.all(
        list.map(async restaurant => {
          const layout = await layoutRepository.load(user, restaurant.id);
          return {
            restaurant,
            stats: layout ? layoutStats(layout) : EMPTY_STATS,
            readiness: readiness(restaurant, layout),
          };
        }),
      );
      if (id === run.current) {
        setItems(summaries);
        setLoaded(true);
        setError(null);
      }
    } catch (e: any) {
      // Keep whatever was loaded before; the screens show it as stale.
      if (id === run.current) {
        setError(e?.message ?? 'Could not load restaurants');
      }
    } finally {
      if (id === run.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    setLoaded(false);
    setItems([]);
    setActiveId(null);
    refresh();
  }, [refresh]);

  useEffect(
    () =>
      changeFeed.subscribe(e => {
        if (e.kind !== 'bookings') {
          refresh();
        }
      }),
    [refresh],
  );

  const value = useMemo<AdminContextValue>(() => {
    const active = items.find(i => i.restaurant.id === activeId) ?? items[0] ?? null;
    return {
      loading,
      error,
      stale: loaded && !!error,
      refreshing,
      loaded,
      items,
      active,
      setActiveId,
      refresh,
    };
  }, [items, activeId, loading, error, loaded, refreshing, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useAdmin = () => {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error('useAdmin outside AdminProvider');
  }
  return v;
};

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSessionUser } from '@features/session';
import { layoutStats, LayoutStats } from '@features/layout-engine';
import { layoutRepository, restaurantRepository, Restaurant } from '@features/restaurants';

export interface RestaurantSummary {
  restaurant: Restaurant;
  stats: LayoutStats;
}

interface AdminContextValue {
  loading: boolean;
  error: string | null;
  items: RestaurantSummary[];
  active: RestaurantSummary | null;
  setActiveId: (id: string) => void;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AdminContextValue | null>(null);

/** Restaurants the signed-in owner can manage, with layout totals. */
export const AdminProvider = ({ children }: { children: React.ReactNode }) => {
  const user = useSessionUser();
  const [items, setItems] = useState<RestaurantSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!user) {
      return;
    }
    try {
      const list = await restaurantRepository.list(user);
      const summaries = await Promise.all(
        list.map(async restaurant => {
          const layout = await layoutRepository.load(user, restaurant.id);
          return {
            restaurant,
            stats: layout ? layoutStats(layout) : { tables: 0, seats: 0, reservableTables: 0, objects: 0 },
          };
        }),
      );
      setItems(summaries);
      setError(null);
    } catch (e: any) {
      setError(e?.message ?? 'Could not load restaurants');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    setLoading(true);
    setActiveId(null);
    refresh();
  }, [refresh]);

  const value = useMemo<AdminContextValue>(() => {
    const active = items.find(i => i.restaurant.id === activeId) ?? items[0] ?? null;
    return { loading, error, items, active, setActiveId, refresh };
  }, [items, activeId, loading, error, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useAdmin = () => {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error('useAdmin outside AdminProvider');
  }
  return v;
};

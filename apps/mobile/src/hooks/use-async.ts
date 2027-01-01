import { useCallback, useEffect, useState } from 'react';

import { isOfflineError } from '@/lib/api';

export type AsyncState<T> = {
  data: T;
  loading: boolean;
  error: string | null;
  offline: boolean;
  refresh: () => void;
};

export function useAsync<T>(loader: () => Promise<T>, initial: T): AsyncState<T> {
  const [data, setData] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    setOffline(false);
    setTick((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;

    loader()
      .then((result) => {
        if (!active) return;
        setData(result);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setOffline(isOfflineError(caught));
        setError(caught instanceof Error ? caught.message : 'Something went wrong.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
    // The loader is recreated by callers; tick is the refresh trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  return { data, loading, error, offline, refresh };
}

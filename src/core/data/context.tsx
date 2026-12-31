"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { createDexieStore } from "./dexie-store";
import { closeStaleSessions, requestPersistentStorage } from "./maintenance";
import type { LantunStore } from "./repositories";

const StoreContext = createContext<LantunStore | null>(null);

export function DataStoreProvider({
  store,
  children,
}: {
  store?: LantunStore;
  children: ReactNode;
}) {
  const [value] = useState<LantunStore>(() => store ?? createDexieStore());

  useEffect(() => {
    void requestPersistentStorage();
    closeStaleSessions(value).catch(() => undefined);
  }, [value]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useDataStore(): LantunStore {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useDataStore must be used inside <DataStoreProvider>");
  return store;
}

export interface QueryState<T> {
  data: T | undefined;
  loading: boolean;
  error: Error | null;
}

/** Runs `query` against the store and again after every write. */
export function useStoreQuery<T>(
  query: (store: LantunStore) => Promise<T>,
): QueryState<T> {
  const store = useDataStore();
  const queryRef = useRef(query);
  const [state, setState] = useState<QueryState<T>>({
    data: undefined,
    loading: true,
    error: null,
  });

  useEffect(() => {
    queryRef.current = query;
  });

  useEffect(() => {
    let active = true;
    let latest = 0;
    // Only the newest query may update state, so a slow older read cannot overwrite fresher data.
    const run = () => {
      const seq = ++latest;
      queryRef.current(store).then(
        (data) =>
          active && seq === latest && setState({ data, loading: false, error: null }),
        (error: unknown) =>
          active &&
          seq === latest &&
          setState((s) => ({
            ...s,
            loading: false,
            error: error instanceof Error ? error : new Error(String(error)),
          })),
      );
    };
    run();
    const unsubscribe = store.subscribe(run);
    return () => {
      active = false;
      unsubscribe();
    };
  }, [store]);

  return state;
}

"use client";

import { useState, type ReactNode } from "react";
import { QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { del, get, set } from "idb-keyval";

const CACHE_KEY = "auvp_ui_rq_cache_v1";

function createIdbPersister() {
  return createAsyncStoragePersister({
    key: CACHE_KEY,
    storage: {
      getItem: async (k) => {
        if (typeof window === "undefined") return null;
        return (await get<string>(k)) ?? null;
      },
      setItem: async (k, v) => {
        if (typeof window === "undefined") return;
        await set(k, v);
      },
      removeItem: async (k) => {
        if (typeof window === "undefined") return;
        await del(k);
      },
    },
    throttleTime: 1000,
  });
}

export async function clearPersistedCache() {
  if (typeof window === "undefined") return;
  try {
    await del(CACHE_KEY);
  } catch {
    // ignore
  }
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 2 * 60 * 1000, // 2 min default
            gcTime: 1000 * 60 * 60 * 24 * 7, // 7 days in IndexedDB cache
            refetchOnWindowFocus: false,
            retry: (count, err) => {
              const status = (err as { status?: number })?.status;
              if (status === 401 || status === 403 || status === 400) return false;
              return count < 2;
            },
          },
        },
      }),
  );

  const [persister] = useState(createIdbPersister);

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24 * 7,
        buster: "v1",
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

"use client";

import { useSyncExternalStore } from "react";
import type { BrowserStore } from "@/lib/browserStore";

/** Текущее значение хранилища (src/lib/browserStore.ts и сторы на IndexedDB); на сервере и при гидратации — пустое */
export function useBrowserStore<T>(
  store: Pick<BrowserStore<T>, "subscribe" | "get" | "getServer">,
): T {
  return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}

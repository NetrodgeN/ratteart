"use client";

import {useSyncExternalStore} from "react";
import type {BrowserStore} from "@/lib/browserStore";

/** Текущее значение хранилища из src/lib/browserStore.ts; на сервере и при гидратации — пустое */
export function useBrowserStore<T>(store: BrowserStore<T>): T {
    return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}

"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Значение, которое есть только в браузере (navigator, localStorage) и само не меняется:
    на сервере и при гидратации — fallback, после — read(). Замена useEffect с setState после монтирования.
    read должен возвращать примитив: объект, созданный заново при каждом вызове, зациклит рендер */
export function useBrowserValue<T extends string | number | boolean | null>(
  read: () => T,
  fallback: T,
): T {
  return useSyncExternalStore(subscribe, read, () => fallback);
}

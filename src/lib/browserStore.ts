/* Значение из localStorage как внешнее хранилище для useSyncExternalStore (хук — src/lib/useBrowserStore.ts).
   localStorage читаем один раз, дальше значение живёт в памяти, а подписчики узнают о каждом изменении.
   Так компонентам не нужен useEffect с setState после гидратации, и все они видят одно и то же значение. */

export type BrowserStore<T> = {
  subscribe: (listener: () => void) => () => void;
  get: () => T;
  /** Значение на сервере и при гидратации */
  getServer: () => T;
  /** false — значение не поместилось в localStorage (или хранилище недоступно) */
  set: (next: T) => boolean;
};

/** То же внешнее хранилище, но только в памяти: для значения, которое не переживает перезагрузку */
export function createMemoryStore<T>(empty: T): BrowserStore<T> {
  let value = empty;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    get: () => value,
    getServer: () => empty,
    set(next) {
      value = next;
      listeners.forEach((listener) => listener());
      return true;
    },
  };
}

export function createBrowserStore<T>(
  key: string,
  empty: T,
  options: {
    /** Не поместилось в localStorage — всё равно держим в памяти до перезагрузки страницы */
    keepUnsaved?: boolean;
    /** Приводит прочитанное из localStorage к допустимому виду */
    normalize?: (stored: unknown) => T;
  } = {},
): BrowserStore<T> {
  const { keepUnsaved = false, normalize = (stored: unknown) => stored as T } = options;
  const memory = createMemoryStore(empty);
  let loaded = false;

  /** Строка из localStorage → значение; нет строки, мусор или хранилище недоступно (приватный режим) — пустое */
  const read = (raw: () => string | null): T => {
    try {
      const text = raw();
      return text ? normalize(JSON.parse(text)) : empty;
    } catch {
      return empty;
    }
  };

  const persist = (next: T) => {
    try {
      if (next === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next));
      return true;
    } catch {
      return false;
    }
  };

  return {
    subscribe: memory.subscribe,
    get() {
      if (!loaded) {
        loaded = true;
        memory.set(read(() => localStorage.getItem(key)));
        // Другая вкладка поменяла значение — подхватываем, иначе эта перезапишет его своим старым.
        // window нет в юнит-тестах (node с подменённым localStorage)
        if (typeof window !== "undefined") {
          window.addEventListener("storage", (event) => {
            // key === null — хранилище очистили целиком
            if (event.key !== key && event.key !== null) return;
            memory.set(read(() => event.newValue));
          });
        }
      }
      return memory.get();
    },
    getServer: memory.getServer,
    set(next) {
      const saved = persist(next);
      // Сброс (null) применяем всегда: удалять из недоступного хранилища нечего
      if (saved || keepUnsaved || next === null) {
        loaded = true;
        memory.set(next);
      }
      return saved;
    },
  };
}

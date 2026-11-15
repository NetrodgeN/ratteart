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

export function createBrowserStore<T>(key: string, empty: T, options: {
    /** Не поместилось в localStorage — всё равно держим в памяти до перезагрузки страницы */
    keepUnsaved?: boolean;
    /** Приводит прочитанное из localStorage к допустимому виду */
    normalize?: (stored: unknown) => T;
} = {}): BrowserStore<T> {
    const {keepUnsaved = false, normalize = (stored: unknown) => stored as T} = options;
    let value = empty;
    let loaded = false;
    const listeners = new Set<() => void>();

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
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        get() {
            if (!loaded) {
                loaded = true;
                try {
                    const raw = localStorage.getItem(key);
                    if (raw) value = normalize(JSON.parse(raw));
                } catch {
                    // хранилище недоступно (приватный режим) или в нём мусор — остаёмся с пустым значением
                }
            }
            return value;
        },
        getServer: () => empty,
        set(next) {
            const saved = persist(next);
            // Сброс (null) применяем всегда: удалять из недоступного хранилища нечего
            if (saved || keepUnsaved || next === null) {
                loaded = true;
                value = next;
                listeners.forEach((listener) => listener());
            }
            return saved;
        },
    };
}

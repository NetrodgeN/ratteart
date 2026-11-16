/* Небольшой помощник для IndexedDB: одна база, два хранилища объектов (ключи задаёт вызывающий).
   Здесь лежит то, что не помещается в localStorage: референсы к заказу и рабочий макет конструктора.
   Ничего не выбрасывает: если база недоступна (приватный режим, квота), операция возвращает {ok: false},
   и вызывающий сам решает, как жить дальше (обычно — работать в памяти до перезагрузки). */

const DB_NAME = "che-hole";
const DB_VERSION = 1;

export type IdbStore = "references" | "constructor-draft";
const STORES: IdbStore[] = ["references", "constructor-draft"];

export type IdbResult<T> = { ok: true; value: T } | { ok: false };
const FAILED: IdbResult<never> = {ok: false};

let opening: Promise<IDBDatabase | null> | undefined;

function openDb() {
    opening ??= new Promise<IDBDatabase | null>((resolve) => {
        try {
            const request = indexedDB.open(DB_NAME, DB_VERSION);
            request.onupgradeneeded = () => {
                for (const name of STORES) {
                    if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name);
                }
            };
            request.onsuccess = () => {
                const db = request.result;
                // Другая вкладка обновляет схему — отпускаем базу, следующий вызов откроет её заново
                db.onversionchange = () => {
                    db.close();
                    opening = undefined;
                };
                resolve(db);
            };
            request.onerror = () => resolve(null);
            request.onblocked = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
    return opening;
}

async function run<T>(store: IdbStore, mode: IDBTransactionMode, action: (objects: IDBObjectStore) => IDBRequest<T>): Promise<IdbResult<T>> {
    const db = await openDb();
    if (!db) return FAILED;
    return new Promise<IdbResult<T>>((resolve) => {
        try {
            const transaction = db.transaction(store, mode);
            const request = action(transaction.objectStore(store));
            // Ждём завершения транзакции, а не запроса: только тогда запись точно на диске
            transaction.oncomplete = () => resolve({ok: true, value: request.result});
            transaction.onerror = () => resolve(FAILED);
            transaction.onabort = () => resolve(FAILED);
        } catch {
            resolve(FAILED);
        }
    });
}

export const idbGet = <T>(store: IdbStore, key: string) =>
    run<T | undefined>(store, "readonly", (objects) => objects.get(key));

export const idbGetAll = <T>(store: IdbStore) =>
    run<T[]>(store, "readonly", (objects) => objects.getAll());

export const idbPut = (store: IdbStore, key: string, value: unknown) =>
    run(store, "readwrite", (objects) => objects.put(value, key));

export const idbDelete = (store: IdbStore, key: string) =>
    run(store, "readwrite", (objects) => objects.delete(key));

export const idbClear = (store: IdbStore) =>
    run(store, "readwrite", (objects) => objects.clear());

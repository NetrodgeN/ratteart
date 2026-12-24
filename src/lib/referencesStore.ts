/* Референсы к заказу своего дизайна: до отправки заявки живут только в браузере (IndexedDB, см. src/lib/idb.ts).
   Контракт тот же, что у browserStore: компоненты читают снимок через useBrowserStore.
   Память — источник правды, запись в IndexedDB идёт следом; не удалась — референсы живут до перезагрузки страницы. */

import { compressImage, createId, validateImageFile } from "@/lib/caseDesign";
import { idbClear, idbDelete, idbGetAll, idbPut } from "@/lib/idb";

export const MAX_REFERENCES = 3;
/** Файл, который не приложился, и причина */
export type ReferenceError = { file?: string; reason: string };

export const REFERENCES_LIMIT_HINT = `Можно не больше ${MAX_REFERENCES} изображений`;

/** url — object URL для миниатюры; создаётся при добавлении или загрузке, отзывается при удалении */
export type Reference = { id: string; name: string; blob: Blob; url: string };

export type ReferencesSnapshot = {
  items: Reference[];
  /** false — браузер не дал сохранить референсы: после перезагрузки страницы они пропадут */
  persisted: boolean;
};

/** order — порядок добавления: первым в конструктор уходит самый ранний референс */
type StoredReference = { id: string; name: string; blob: Blob; order: number };

const STORE = "references";
const EMPTY: ReferencesSnapshot = { items: [], persisted: true };

let snapshot = EMPTY;
let nextOrder = 0;
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();

/** Изменения идут по очереди: сжатие долгое, и отправка заявки или очистка должны дождаться начатого add —
    иначе референс не уйдёт с заявкой или вернётся в IndexedDB после clear */
let queue: Promise<unknown> = Promise.resolve();
const enqueue = <T>(task: () => Promise<T>): Promise<T> => {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
};

// Снимок — новый объект только при изменении: useSyncExternalStore сравнивает по ссылке
const emit = (next: ReferencesSnapshot) => {
  snapshot = next;
  listeners.forEach((listener) => listener());
};

/** Снимок из IndexedDB. Уже показанные референсы сохраняют свой object URL, пропавшие — отзывают его */
const readStored = async () => {
  const result = await idbGetAll<StoredReference>(STORE);
  if (!result.ok) {
    emit({ ...snapshot, persisted: false });
    return;
  }
  const stored = [...result.value].sort((a, b) => a.order - b.order).slice(0, MAX_REFERENCES);
  if (stored.length) nextOrder = Math.max(nextOrder, stored[stored.length - 1].order + 1);
  const shown = new Map(snapshot.items.map((item) => [item.id, item]));
  const items = stored.map(
    ({ id, name, blob }) => shown.get(id) ?? { id, name, blob, url: URL.createObjectURL(blob) },
  );
  snapshot.items
    .filter((item) => !items.includes(item))
    .forEach((item) => URL.revokeObjectURL(item.url));
  if (items.length || snapshot.items.length) emit({ ...snapshot, items });
};

/** Другие вкладки: «Хочу похожий» в одной должен появиться в открытой форме заказа в другой */
let channel: BroadcastChannel | undefined;
const notifyTabs = () => channel?.postMessage("changed");

/** Чтение из IndexedDB — один раз; все изменения ждут его, чтобы не разойтись с сохранённым */
const load = () =>
  (loading ??= readStored().then(() => {
    if (typeof BroadcastChannel === "undefined") return;
    channel = new BroadcastChannel("references");
    channel.onmessage = () => void enqueue(readStored);
  }));

export const referencesStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get() {
    void load();
    return snapshot;
  },
  getServer: () => EMPTY,

  /** Проверяет, сжимает и прикладывает файлы. Возвращает, какие не подошли и почему (file нет — у лимита) */
  add: (files: File[]): Promise<ReferenceError[]> =>
    enqueue(async () => {
      await load();
      const errors: ReferenceError[] = [];
      for (const file of files) {
        if (snapshot.items.length >= MAX_REFERENCES) {
          errors.push({ reason: REFERENCES_LIMIT_HINT });
          break;
        }
        const invalid = validateImageFile(file);
        if (invalid) {
          errors.push({ file: file.name, reason: invalid });
          continue;
        }
        let blob: Blob;
        try {
          blob = await compressImage(file);
        } catch (error) {
          errors.push({
            file: file.name,
            reason: error instanceof Error ? error.message : "не удалось прочитать",
          });
          continue;
        }
        const id = createId();
        const order = nextOrder++;
        emit({
          ...snapshot,
          items: [...snapshot.items, { id, name: file.name, blob, url: URL.createObjectURL(blob) }],
        });
        const saved = await idbPut(STORE, id, {
          id,
          name: file.name,
          blob,
          order,
        } satisfies StoredReference);
        if (!saved.ok && snapshot.persisted) emit({ ...snapshot, persisted: false });
      }
      if (errors.length < files.length) notifyTabs();
      return errors;
    }),

  /** Снимок после чтения из IndexedDB — для проверок вне страницы заказа, где стор ещё никто не читал */
  loaded: () =>
    load()
      .then(() => queue)
      .then(() => snapshot),

  /** Дожидается начатых изменений: после него в снимке всё, что клиент успел приложить */
  settled: () => queue.then(() => undefined),

  remove: (id: string) =>
    enqueue(async () => {
      await load();
      const item = snapshot.items.find((reference) => reference.id === id);
      if (!item) return;
      URL.revokeObjectURL(item.url);
      emit({ ...snapshot, items: snapshot.items.filter((reference) => reference.id !== id) });
      await idbDelete(STORE, id);
      notifyTabs();
    }),

  clear: () =>
    enqueue(async () => {
      await load();
      snapshot.items.forEach((reference) => URL.revokeObjectURL(reference.url));
      if (snapshot.items.length) emit({ ...snapshot, items: [] });
      await idbClear(STORE);
      notifyTabs();
    }),
};

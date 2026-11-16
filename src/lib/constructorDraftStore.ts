/* Рабочий макет конструктора: то, что сейчас на холсте. Лежит в IndexedDB (src/lib/idb.ts), а не в localStorage:
   картинка в макете — data URL на несколько мегабайт, а в ~5 МБ localStorage уже живут варианты и макет заказа.
   Хранится только CaseDesign; история отмены, выбранная картинка и булавка выреза — состояние сеанса.
   Контракт тот же, что у browserStore: компоненты читают снимок через useBrowserStore. */

import type {CaseDesign} from "@/lib/caseDesign";
import {idbDelete, idbGet, idbPut} from "@/lib/idb";

/** ready: false — макет ещё читается из IndexedDB (и на сервере, и при гидратации) */
export type ConstructorDraft = { ready: boolean; design: CaseDesign | null };

const STORE = "constructor-draft";
const KEY = "current";
const LOADING: ConstructorDraft = {ready: false, design: null};

let snapshot = LOADING;
/** Запись была: чтение, которое ещё не завершилось, свой результат отбрасывает */
let written = false;
let loading: Promise<void> | undefined;
const listeners = new Set<() => void>();

const emit = (next: ConstructorDraft) => {
    snapshot = next;
    listeners.forEach((listener) => listener());
};

const load = () => loading ??= idbGet<CaseDesign>(STORE, KEY).then((result) => {
    // Записанное позже важнее прочитанного
    if (written) return;
    // IndexedDB недоступна — работаем в памяти: переходы между страницами макет переживает, перезагрузку нет
    emit({ready: true, design: result.ok ? result.value ?? null : null});
});

const write = (design: CaseDesign | null) => {
    written = true;
    // Читать после записи уже нечего
    loading ??= Promise.resolve();
    emit({ready: true, design});
    void (design ? idbPut(STORE, KEY, design) : idbDelete(STORE, KEY));
};

export const constructorDraftStore = {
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
    getServer: () => LOADING,

    /** Рабочий макет после окончания чтения — для кода вне рендера */
    async read() {
        await load();
        return snapshot.design;
    },

    set(design: CaseDesign) {
        write(design);
    },

    clear() {
        write(null);
    },
};

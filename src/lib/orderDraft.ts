/* Черновик текста формы заказа: переживает уход в конструктор и перезагрузку страницы.
   Согласие и поле-ловушка сюда не входят — согласие дают заново при каждой отправке. */

import { createBrowserStore } from "@/lib/browserStore";

export type OrderDraft = {
  name: string;
  email: string;
  telegram: string;
  phoneModel: string;
  level: string;
  idea: string;
};

export const EMPTY_DRAFT: OrderDraft = {
  name: "",
  email: "",
  telegram: "",
  phoneModel: "",
  level: "",
  idea: "",
};

const normalize = (stored: unknown): OrderDraft | null => {
  if (typeof stored !== "object" || stored === null) return null;
  const draft = { ...EMPTY_DRAFT };
  for (const key of Object.keys(EMPTY_DRAFT) as (keyof OrderDraft)[]) {
    const value = (stored as Record<string, unknown>)[key];
    if (typeof value === "string") draft[key] = value;
  }
  return draft;
};

/** null — черновика нет. keepUnsaved: форма должна работать и при недоступном localStorage,
    иначе управляемые поля «не печатались» бы */
export const orderDraftStore = createBrowserStore<OrderDraft | null>("order-draft", null, {
  keepUnsaved: true,
  normalize,
});

export const updateOrderDraft = (patch: Partial<OrderDraft>) => {
  orderDraftStore.set({ ...EMPTY_DRAFT, ...orderDraftStore.get(), ...patch });
};

export const clearOrderDraft = () => {
  orderDraftStore.set(null);
};

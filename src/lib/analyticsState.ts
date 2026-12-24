/* Что сейчас разрешено: есть ли счётчик в этой сборке, что ответил посетитель и открыт ли баннер.
   Без NEXT_PUBLIC_YM_ID (его задаёт только production-сборка) и без согласия allowed() — false */

import { type Consent, normalizeConsent } from "@/lib/analyticsConsent";
import { createBrowserStore, createMemoryStore } from "@/lib/browserStore";

export const COUNTER_ID = Number(process.env.NEXT_PUBLIC_YM_ID) || 0;

export const analyticsAvailable = COUNTER_ID > 0;

export const consentStore = createBrowserStore<Consent | null>("analytics-consent", null, {
  keepUnsaved: true,
  normalize: normalizeConsent,
});

export const allowed = () => analyticsAvailable && consentStore.get()?.answer === "accepted";

/** «Настройки cookie» в подвале открывают баннер снова. Значение — кнопка, на которую вернуть фокус
    после ответа; null — закрыто */
export const settingsStore = createMemoryStore<HTMLElement | null>(null);

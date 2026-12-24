"use client";

import { analyticsAvailable, settingsStore } from "@/lib/analyticsState";
import { useBrowserValue } from "@/lib/useBrowserValue";

/** Ссылка в подвале, открывающая выбор об аналитике снова. Без счётчика выбирать нечего */
export default function CookieSettings() {
  const available = useBrowserValue(() => analyticsAvailable, false);
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={(event) => settingsStore.set(event.currentTarget)}>
      Настройки cookie
    </button>
  );
}

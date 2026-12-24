/* Согласие на аналитику (GLOSSARY.md): что хранится в браузере и когда спрашивать заново.
   Без зависимостей: тесты Playwright берут отсюда версию */

/** Версия текста баннера и /cookies, с которым согласился посетитель. Поменялся смысл текста
    (что собираем, кто обрабатывает, зачем) — увеличь: у всех спросим заново */
export const ANALYTICS_CONSENT_VERSION = 1;
/** Дата редакции /cookies. Меняешь текст — меняй и дату */
export const COOKIES_DATE = "2026-12-24";

export type ConsentAnswer = "accepted" | "declined";
export type Consent = { answer: ConsentAnswer; date: string; version: number };

export const createConsent = (answer: ConsentAnswer, date = new Date()): Consent => ({
  answer,
  date: date.toISOString(),
  version: ANALYTICS_CONSENT_VERSION,
});

/** null — ответа на действующую версию нет */
export function normalizeConsent(stored: unknown): Consent | null {
  if (typeof stored !== "object" || stored === null) return null;
  const { answer, date, version } = stored as Partial<Consent>;
  if (version !== ANALYTICS_CONSENT_VERSION || typeof date !== "string") return null;
  if (answer !== "accepted" && answer !== "declined") return null;
  return { answer, date, version };
}

/** Значения Domain, с которыми мог быть поставлен cookie на этом хосте ("" — без Domain).
    Метрика ставит свои на домен верхнего уровня: с www.example.ru — на .example.ru */
export function cookieDomains(hostname: string): string[] {
  const parts = hostname.split(".");
  return ["", ...parts.slice(0, -1).map((_, i) => `.${parts.slice(i).join(".")}`)];
}

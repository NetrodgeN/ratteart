/**
 * Проверка полей заявки — одна для формы (до загрузки картинок на сервер) и для Server Action
 * (последняя защита: экшен можно вызвать и в обход формы). Без серверных зависимостей
 */

/** Поля формы, у которых показывается своя ошибка — в порядке на листе */
export const ORDER_FIELDS = ["name", "email", "telegram", "idea", "consent"] as const;
export type OrderField = (typeof ORDER_FIELDS)[number];
export type OrderFieldErrors = Partial<Record<OrderField, string>>;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Ник Telegram: 5–32 латинских буквы, цифры или _ */
const TELEGRAM_USERNAME_PATTERN = /^[a-zA-Z0-9_]{5,32}$/;

/**
 * Ник из того, что ввёл клиент: «@nick», «nick», «t.me/nick», «https://t.me/nick».
 * "" — поле пустое, null — введено, но на ник не похоже
 */
export function parseTelegram(input: string): string | null {
  const value = input
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?(t\.me|telegram\.me)\//i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "");
  if (!value) return "";
  return TELEGRAM_USERNAME_PATTERN.test(value) ? value : null;
}

/** Все ошибки полей заявки. Покупка готового чехла — когда в форме есть product */
export function validateOrder(formData: FormData): OrderFieldErrors {
  const value = (name: string) => {
    const raw = formData.get(name);
    return typeof raw === "string" ? raw.trim() : "";
  };
  const errors: OrderFieldErrors = {};
  if (!value("name")) errors.name = "Напиши, как к тебе обращаться";
  if (!value("email")) errors.email = "Без почты я не смогу ответить";
  else if (!EMAIL_PATTERN.test(value("email")))
    errors.email = "Проверь почту: похоже, в адресе опечатка";
  if (parseTelegram(value("telegram")) === null)
    errors.telegram = "Проверь ник: в Telegram это 5–32 латинских буквы, цифры или _";
  if (!value("idea"))
    errors.idea = value("product")
      ? "Напиши пару слов к покупке"
      : "Расскажи хотя бы пару слов об идее";
  if (formData.get("consent") !== "on")
    errors.consent = "Поставь галочку: без согласия я не могу принять заявку";
  return errors;
}

/** Первое по порядку на листе поле с ошибкой */
export const firstInvalidField = (errors: OrderFieldErrors) =>
  ORDER_FIELDS.find((field) => errors[field]);

/**
 * Проверка полей заявки — одна для формы (до загрузки картинок на сервер) и для Server Action
 * (последняя защита: экшен можно вызвать и в обход формы). Без серверных зависимостей
 */

/** Поля формы, у которых показывается своя ошибка — в порядке на листе */
export const ORDER_FIELDS = [
  "name",
  "email",
  "telegram",
  "phoneModel",
  "idea",
  "policy",
  "consent",
] as const;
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

/** Все ошибки полей заявки. Каждая — в одну строку под полем шириной от ~240px. Покупка готового чехла — когда в форме есть product */
export function validateOrder(formData: FormData): OrderFieldErrors {
  const value = (name: string) => {
    const raw = formData.get(name);
    return typeof raw === "string" ? raw.trim() : "";
  };
  const errors: OrderFieldErrors = {};
  if (!value("name")) errors.name = "Напиши, как к тебе обращаться";
  if (!value("email")) errors.email = "Без почты я не смогу ответить";
  else if (!EMAIL_PATTERN.test(value("email"))) errors.email = "Похоже, в почте опечатка";
  const telegram = parseTelegram(value("telegram"));
  if (telegram === "") errors.telegram = "Оставь ник в Telegram";
  else if (telegram === null) errors.telegram = "Ник: латиница, цифры и _, 5–32";
  // У готового чехла модель уже известна — её спрашиваем только для своего дизайна
  if (!value("product") && !value("phoneModel")) errors.phoneModel = "Напиши модель телефона";
  // Пожелания к своему дизайну необязательны, комментарий к покупке — обязателен
  if (value("product") && !value("idea")) errors.idea = "Напиши пару слов к покупке";
  if (formData.get("policy") !== "on") errors.policy = "Отметь, что прочитал(а) документы";
  if (formData.get("consent") !== "on") errors.consent = "Поставь галочку согласия";
  return errors;
}

/** Первое по порядку на листе поле с ошибкой */
export const firstInvalidField = (errors: OrderFieldErrors) =>
  ORDER_FIELDS.find((field) => errors[field]);

/** Почему заявка не отправилась. field_* — поле, на котором остановила проверка */
export type OrderErrorReason =
  | `field_${OrderField}`
  | "design"
  | "references"
  | "product_taken"
  | "rate_limit"
  | "save_failed"
  | "network";

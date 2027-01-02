import type { Order } from "../payload-types";
import { orderLevels } from "./orderLevels";
import siteUrl from "./siteUrl";

/** Разрешение сервера не зависит от реквизитов. Ошибка настройки не должна терять задания. */
export function telegramSettings(env: Record<string, string | undefined> = process.env) {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  return {
    enabled: env.TELEGRAM_NOTIFICATIONS_ENABLED === "true",
    credentials: token && chatId ? { token, chatId } : undefined,
  };
}

export function orderMessage(
  order: Pick<Order, "id" | "createdAt" | "level" | "preview" | "references">,
  product?: { title: string; price: number },
) {
  const date = new Date(order.createdAt);
  const timeZone = "Europe/Moscow";
  const day = date.toLocaleDateString("ru-RU", { timeZone, day: "numeric", month: "long" });
  const time = date.toLocaleTimeString("ru-RU", { timeZone, hour: "2-digit", minute: "2-digit" });
  if (product)
    return [
      `🛍 Новый заказ №${order.id}`,
      "Готовый чехол",
      product.title,
      `Цена — ${Number(product.price)
        .toLocaleString("ru-RU")
        .replace(/\u00a0/g, " ")} ₽`,
      "",
      `🕐 ${day}, ${time} МСК`,
    ].join("\n");
  return [
    `🎨 Новый заказ №${order.id}`,
    "Свой дизайн",
    `Сложность — ${orderLevels.find((level) => level.value === order.level)?.label ?? "Не указана"}`,
    `Макет — ${order.preview ? "Есть" : "Нет"}`,
    `Референсы — ${order.references?.length ?? 0}`,
    "",
    `🕐 ${day}, ${time} МСК`,
  ].join("\n");
}

export const fakeTelegram = () =>
  process.env.NODE_ENV === "development" && process.env.TELEGRAM_E2E === "true";
export type DeliveryResult =
  | { ok: true }
  | { ok: false; error: "settings" | "network" | "telegram"; retryAfter?: number };

// Не логируем исключение fetch и тело ответа. Адрес запроса содержит токен.
export async function sendTelegram(
  text: string,
  id?: number,
  settings = telegramSettings(),
  request: typeof fetch = fetch,
): Promise<DeliveryResult> {
  if (settings.enabled && fakeTelegram()) return { ok: true };
  if (!settings.enabled || !settings.credentials) return { ok: false, error: "settings" };
  const { token, chatId } = settings.credentials;
  try {
    const response = await request(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        chat_id: chatId,
        text,
        reply_markup: id
          ? {
              inline_keyboard: [
                [{ text: "Открыть в админке", url: siteUrl(`/admin/collections/orders/${id}`) }],
              ],
            }
          : undefined,
      }),
    });
    const body = await response.json();
    if (response.ok && body.ok === true) return { ok: true };
    const seconds = body.parameters?.retry_after;
    return {
      ok: false,
      error: "telegram",
      retryAfter: Number.isSafeInteger(seconds) && seconds > 0 ? seconds : undefined,
    };
  } catch {
    return { ok: false, error: "network" };
  }
}

export function retrySeconds(attempt: number, retryAfter = 0) {
  return Math.max([30, 120, 300, 900, 1800][attempt - 1] ?? 3600, retryAfter);
}

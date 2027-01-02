import type { Payload } from "payload";
import { sendTelegram, telegramSettings } from "./telegram";
import { deliverNext } from "./telegramOutbox";

// Сразу после commit и по таймеру. Прерванная обработка не блокирует следующую попытку.
export async function drainNotifications(payload: Payload) {
  try {
    for (let i = 0; i < 20; i++) {
      if (!(await deliverNext(payload, sendTelegram))) break;
    }
  } catch {
    payload.logger.error("Не удалось обработать очередь Telegram");
  }
}

const runtime = globalThis as typeof globalThis & { telegramTimer?: NodeJS.Timeout };
export function startNotifications(payload: Payload) {
  if (!telegramSettings().enabled || runtime.telegramTimer) return;
  runtime.telegramTimer = setInterval(() => void drainNotifications(payload), 15000);
  runtime.telegramTimer.unref();
  void drainNotifications(payload);
}

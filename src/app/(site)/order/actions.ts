"use server";

import config from "@payload-config";
import { headers } from "next/headers";
import { getPayload, type Payload } from "payload";
import { formText, type OrderError, parseOrderRequest, PRODUCT_TAKEN } from "@/lib/orderRequest";
import { placeOrder } from "@/lib/placeOrder";
import { drainNotifications } from "@/lib/telegramWorker";
import { rateLimit } from "@/lib/rateLimit";

export type OrderState =
  | { status: "idle" }
  // orderId нет только в ответе боту, попавшему в ловушку
  | { status: "success"; orderId?: number }
  | ({ status: "error" } & OrderError);

const SAVE_FAILED: OrderError = {
  reason: "save_failed",
  message: "Не получилось отправить заявку. Попробуй ещё раз чуть позже.",
};

/**
 * Отправка формы заказа. Публичная — вызывается без входа. Здесь только защита от ботов и частых запросов:
 * заявку проверяет parseOrderRequest, сохраняет placeOrder
 */
export async function submitOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  // Ловушка для ботов: настоящий посетитель это поле не видит. Боту отвечаем «успехом», ничего не сохраняя
  if (formText(formData, "website", 200)) return { status: "success" };

  // IP приходит от прокси (Traefik из Coolify ставит X-Real-IP). В разработке и тестах лимит выключен
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-real-ip") ?? "unknown";
  if (process.env.NODE_ENV === "production" && !rateLimit(`order:${ip}`, 5, 10 * 60 * 1000)) {
    return {
      status: "error",
      reason: "rate_limit",
      message: "Слишком много заявок подряд. Попробуй через 10 минут.",
    };
  }

  const parsed = parseOrderRequest(formData);
  if (!parsed.ok) return { status: "error", ...parsed.error };

  let payload: Payload;
  try {
    payload = await getPayload({ config });
  } catch (error) {
    // Без ответа форма решила бы, что пропал интернет. Логгера Payload здесь ещё нет
    console.error("Не удалось подключиться к базе для заказа", error);
    return { status: "error", ...SAVE_FAILED };
  }

  const placed = await placeOrder(payload, parsed.value);
  if (placed.ok) {
    void drainNotifications(payload);
    return { status: "success", orderId: placed.orderId };
  }
  return {
    status: "error",
    ...(placed.reason === "product_taken" ? PRODUCT_TAKEN : SAVE_FAILED),
  };
}

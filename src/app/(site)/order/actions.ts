"use server";

import { headers } from "next/headers";
import { acceptOrder, type OrderResult } from "@/lib/orders/acceptOrder";
import { payloadOrderStorage } from "@/lib/orders/payloadOrderStorage";
import { rateLimit } from "@/lib/rateLimit";

export type OrderState = { status: "idle" } | OrderResult;

/** Публичная отправка формы заказа. Все данные посетителя проверяет acceptOrder. */
export async function submitOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  // IP приходит от прокси (Traefik из Coolify ставит X-Real-IP). В разработке и тестах лимит выключен
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-real-ip") ?? "unknown";
  return acceptOrder(formData, {
    storage: payloadOrderStorage,
    allowSubmission: () =>
      process.env.NODE_ENV !== "production" || rateLimit(`order:${ip}`, 5, 10 * 60 * 1000),
  });
}

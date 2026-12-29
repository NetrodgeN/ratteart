import type { orderLevels } from "./orderLevels";

export type ValidatedOrder = {
  name: string;
  email: string;
  telegram?: string;
  idea: string;
  level?: (typeof orderLevels)[number]["value"];
  phoneModel?: string;
  productId?: number;
  design?: Record<string, unknown>;
  preview?: File;
  sources: File[];
  references: File[];
};

export type SaveOrderResult =
  | { status: "created"; orderId: number }
  | { status: "product_taken" }
  | { status: "save_failed" };

/** Сохраняет файлы и заказ, для готового чехла проверяет доступность и ставит бронь.
 * Если бронь не удалась, заказ и его файлы остаются даже при save_failed. */
export interface OrderStorage {
  save(order: ValidatedOrder): Promise<SaveOrderResult>;
}

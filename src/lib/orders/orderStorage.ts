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

/** Заказ готового чехла и его бронь сохраняются вместе или откатываются вместе. */
export interface OrderStorage {
  save(order: ValidatedOrder): Promise<SaveOrderResult>;
}

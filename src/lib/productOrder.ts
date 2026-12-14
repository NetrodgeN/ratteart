type ProductStatus = "available" | "reserved" | "sold";

const statusRank: Record<ProductStatus, number> = { available: 0, reserved: 1, sold: 2 };

/** Витрина: сначала «В наличии», потом «Забронирован», в конце «Продан».
    Внутри статуса — порядок из админки (сортировка стабильная) */
export const byShopStatus = <T extends { status: ProductStatus }>(products: readonly T[]): T[] =>
  [...products].sort((a, b) => statusRank[a.status] - statusRank[b.status]);

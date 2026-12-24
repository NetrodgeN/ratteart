import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres/drizzle";
import type { PayloadRequest } from "payload";
import type { Product } from "@/payload-types";

type ProductStatus = Product["status"];

/** drizzle текущей транзакции запроса, иначе общий */
async function database(req: PayloadRequest) {
  const adapter = req.payload.db as unknown as PostgresAdapter;
  const transactionID = req.transactionID ? await req.transactionID : undefined;
  return (transactionID !== undefined && adapter.sessions[transactionID]?.db) || adapter.drizzle;
}

/**
 * Снимает бронь с чехла при отмене или удалении заказа `orderId`: reserved → available, только если на этот чехол не ссылается
 * никакой другой неотменённый заказ. У статуса чехла нет ссылки на заказ, поэтому «чья бронь» определяем так.
 * Один запрос, в транзакции `req`. Возвращает true, если чехол вернулся на витрину
 */
export async function releaseProduct(req: PayloadRequest, id: number, orderId: number) {
  const result = await (
    await database(req)
  ).execute(sql`
        UPDATE products SET status = 'available', updated_at = now()
        WHERE id = ${id} AND status = 'reserved'
          AND NOT EXISTS (
            SELECT 1 FROM orders
            WHERE orders.product_id = ${id} AND orders.id <> ${orderId} AND orders.status <> 'cancelled')
        RETURNING id`);
  return result.rows.length > 0;
}

/**
 * Меняет статус готового чехла, только если он сейчас равен `from`. Один условный UPDATE, а не
 * «найти, потом обновить» (так делает payload.update с where), чтобы две операции не забрали один чехол.
 * Идёт в транзакции запроса `req`. Хуки коллекции products при этом не вызываются.
 * Возвращает true, если статус изменился
 */
export async function switchProductStatus(
  req: PayloadRequest,
  id: number,
  from: ProductStatus,
  to: ProductStatus,
) {
  const result = await (
    await database(req)
  ).execute(sql`
        UPDATE products SET status = ${to}, updated_at = now()
        WHERE id = ${id} AND status = ${from}
        RETURNING id`);
  return result.rows.length > 0;
}

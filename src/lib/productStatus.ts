import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres/drizzle";
import type { PayloadRequest } from "payload";
import type { Product } from "@/payload-types";
import { requestTransaction } from "./requestTransaction";

type ProductStatus = Product["status"];

/** drizzle текущей транзакции запроса, иначе общий */
async function database(req: PayloadRequest) {
  const adapter = req.payload.db as unknown as PostgresAdapter;
  return (await requestTransaction(req)) ?? adapter.drizzle;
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
 * Бронирует чехол для покупки с витрины, только если он виден и «В наличии», и возвращает модель, название и цену для уведомления.
 * undefined — чехол скрыт, занят или его нет. Условный UPDATE держит строку до конца транзакции `req`:
 * второй покупатель ждёт, а потом PostgreSQL проверяет условия заново. Без транзакции бронь осталась бы и без заказа
 */
export async function reserveShopProduct(req: PayloadRequest, id: number) {
  const tx = await requestTransaction(req);
  if (!tx) throw new Error("Для брони чехла нужна транзакция заказа");
  const result = await tx.execute<{ phone_model: string; title: string; price: number }>(sql`
        UPDATE products SET status = 'reserved', updated_at = now()
        WHERE id = ${id} AND visible = true AND status = 'available'
        RETURNING phone_model,title,price`);
  return result.rows[0];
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

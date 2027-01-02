import type { PostgresAdapter } from "@payloadcms/db-postgres";
import { sql } from "@payloadcms/db-postgres/drizzle";
import type { Payload, PayloadRequest } from "payload";
import { requestTransaction } from "./requestTransaction";
import { fakeTelegram, retrySeconds, telegramSettings, type DeliveryResult } from "./telegram";

const database = (payload: Payload) => (payload.db as unknown as PostgresAdapter).drizzle;
// Пока глобал ни разу не сохраняли, действует значение по умолчанию.
const enabled = sql`NOT EXISTS (SELECT 1 FROM telegram WHERE enabled=false)`;

export async function enqueue(req: PayloadRequest, id: number, message: string) {
  if (!telegramSettings().enabled) return false;
  const tx = await requestTransaction(req);
  if (!tx) throw Error("Уведомлению нужна транзакция заказа");
  const result = await tx
    .execute(
      sql`INSERT INTO telegram_outbox(order_id,message) SELECT ${id},${message} WHERE ${enabled} RETURNING order_id`,
    )
    .catch(() => {
      // Drizzle включает в исключение параметры SQL, в том числе весь текст.
      throw new Error("Не удалось сохранить уведомление Telegram");
    });
  return result.rows.length > 0;
}

export type DeliveryState =
  | "pending"
  | "retry"
  | "sending"
  | "manual"
  | "failed"
  | "sent"
  | "stopped";
export async function deliveryInfo(payload: Payload, id: number) {
  const result = await database(payload).execute<{
    state: DeliveryState;
    attempts: number;
    sent_at: Date | null;
    enabled: boolean;
  }>(sql`
 SELECT state, attempts, sent_at, ${enabled} AS enabled FROM telegram_outbox WHERE order_id=${id}`);
  return result.rows[0] ?? null;
}

type Send = (text: string, id: number) => Promise<DeliveryResult>;
type Manual = { id: number; attempts: number };

export async function stopDelivery(req: PayloadRequest, id: number) {
  const tx = await requestTransaction(req);
  await (tx ?? database(req.payload))
    .execute(sql`UPDATE telegram_outbox SET state='stopped',message=NULL,due_at=NULL
 WHERE order_id=${id} AND state NOT IN ('sent','stopped')`);
}

// Номер попытки защищает от запоздалого ответа предыдущего обработчика.
export async function deliverNext(payload: Payload, send: Send, manual?: Manual) {
  if (!telegramSettings().enabled) return false;
  const db = database(payload);
  // Playwright может работать с базой разработки. Подмене доступны только заказы тестов.
  const scope = fakeTelegram()
    ? sql`q.order_id IN (SELECT id FROM orders WHERE name LIKE 'E2E %')`
    : sql`true`;
  if (!manual)
    await db.execute(sql`UPDATE telegram_outbox q SET state='failed',due_at=NULL
 WHERE ${scope} AND due_at<=now() AND (created_at<=now()-interval '24 hours' OR state='manual') AND ${enabled}`);
  const eligible = manual
    ? sql`q.order_id=${manual.id} AND q.attempts=${manual.attempts} AND q.state='failed'`
    : sql`q.due_at<=now() AND q.created_at>now()-interval '24 hours' AND q.state<>'manual'`;
  const state = manual ? "manual" : "sending";
  const {
    rows: [job],
  } = await db.execute<{ order_id: number; message: string; attempts: number }>(sql`
 WITH next_job AS (
 SELECT q.order_id FROM telegram_outbox q JOIN orders o ON o.id=q.order_id
 WHERE ${scope} AND ${eligible} AND o.status='new' AND ${enabled}
 ORDER BY q.due_at LIMIT 1 FOR UPDATE OF q SKIP LOCKED
 )
 UPDATE telegram_outbox q SET due_at=now()+interval '60 seconds',attempts=attempts+1,state=${state}
 FROM next_job WHERE q.order_id=next_job.order_id RETURNING q.order_id,q.message,q.attempts`);
  if (!job) return false;
  const result = await send(job.message, job.order_id);
  const owned = sql`order_id=${job.order_id} AND attempts=${job.attempts}`;
  if (result.ok)
    await db.execute(sql`UPDATE telegram_outbox SET state='sent',sent_at=now(),due_at=NULL,message=NULL,error=NULL
 WHERE ${owned} AND state IN (${state},'stopped')`);
  else {
    payload.logger.warn({ category: result.error }, "Не удалось отправить уведомление в Telegram");
    const next = manual
      ? sql`NULL`
      : sql`LEAST(created_at+interval '24 hours',now()+${retrySeconds(job.attempts, result.retryAfter)} * interval '1 second')`;
    await db.execute(
      sql`UPDATE telegram_outbox SET state=${manual ? "failed" : "retry"},error=${result.error},due_at=${next} WHERE ${owned} AND state=${state}`,
    );
  }
  return true;
}

// Один запрос для всей страницы списка заказов.
export async function failedDeliveries(payload: Payload, ids: number[]) {
  if (!ids.length) return new Set<number>();
  const result = await database(payload).execute<{ order_id: number }>(sql`
 SELECT order_id FROM telegram_outbox WHERE state='failed' AND order_id IN (${sql.join(
   ids.map((id) => sql`${id}`),
   sql`,`,
 )})`);
  return new Set(result.rows.map((row) => row.order_id));
}

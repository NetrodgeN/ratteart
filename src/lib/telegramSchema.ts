import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  type AnyPgColumn,
} from "@payloadcms/db-postgres/drizzle/pg-core";

/** Таблица вне коллекций Payload. Клиент не может прочитать сообщение или изменить попытки через REST. */
export function telegramTable(orderId: AnyPgColumn) {
  const time = (name: string) => timestamp(name, { withTimezone: true });
  return pgTable(
    "telegram_outbox",
    {
      orderId: integer("order_id")
        .primaryKey()
        .references(() => orderId, { onDelete: "cascade" }),
      message: text("message"),
      state: text("state").notNull().default("pending"),
      attempts: integer("attempts").notNull().default(0),
      createdAt: time("created_at").defaultNow().notNull(),
      dueAt: time("due_at").defaultNow(),
      sentAt: time("sent_at"),
      error: text("error"),
    },
    (table) => [index("telegram_due_idx").on(table.dueAt)],
  );
}

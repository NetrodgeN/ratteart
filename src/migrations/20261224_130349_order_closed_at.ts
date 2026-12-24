import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" ADD COLUMN "closed_at" timestamp(3) with time zone;`)
  // Заказы, закрытые до появления поля: точной даты нет, берём последнее изменение — оно не раньше закрытия,
  // поэтому заказ не помечается к удалению раньше срока
  await db.execute(sql`
   UPDATE "orders" SET "closed_at" = "updated_at" WHERE "status" IN ('shipped', 'cancelled');`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "orders" DROP COLUMN "closed_at";`)
}

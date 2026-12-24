import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "seo" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"home_title" varchar,
  	"home_description" varchar,
  	"prices_title" varchar,
  	"prices_description" varchar,
  	"faq_title" varchar,
  	"faq_description" varchar,
  	"portfolio_title" varchar,
  	"portfolio_description" varchar,
  	"shop_title" varchar,
  	"shop_description" varchar,
  	"case_constructor_title" varchar,
  	"case_constructor_description" varchar,
  	"order_title" varchar,
  	"order_description" varchar,
  	"privacy_title" varchar,
  	"privacy_description" varchar,
  	"consent_title" varchar,
  	"consent_description" varchar,
  	"cookies_title" varchar,
  	"cookies_description" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "seo" CASCADE;`)
}

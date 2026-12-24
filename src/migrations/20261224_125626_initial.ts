import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_orders_status" AS ENUM('new', 'discussion', 'sketch', 'painting', 'ready', 'shipped', 'cancelled');
  CREATE TYPE "public"."enum_orders_level" AS ENUM('easy', 'medium', 'hard');
  CREATE TYPE "public"."enum_portfolio_type" AS ENUM('аниме', 'игры', 'другое');
  CREATE TYPE "public"."enum_products_status" AS ENUM('available', 'reserved', 'sold');
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'artist');
  CREATE TYPE "public"."enum_home_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__home_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_portfolio_page_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__portfolio_page_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_prices_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__prices_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "orders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"status" "enum_orders_status" DEFAULT 'new' NOT NULL,
  	"product_warning" varchar,
  	"notes" varchar,
  	"name" varchar NOT NULL,
  	"email" varchar,
  	"telegram" varchar,
  	"contact" varchar,
  	"phone_model" varchar,
  	"level" "enum_orders_level",
  	"product_id" integer,
  	"idea" varchar NOT NULL,
  	"preview_id" integer,
  	"design" jsonb,
  	"consent_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "orders_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"order_files_id" integer
  );
  
  CREATE TABLE "order_files" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "portfolio" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"title" varchar NOT NULL,
  	"type" "enum_portfolio_type" DEFAULT 'аниме' NOT NULL,
  	"photo_id" integer NOT NULL,
  	"likes" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "products" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"status" "enum_products_status" DEFAULT 'available' NOT NULL,
  	"visible" boolean DEFAULT true,
  	"title" varchar NOT NULL,
  	"phone_model" varchar NOT NULL,
  	"price" numeric NOT NULL,
  	"photo_id" integer NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "reviews" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"name" varchar NOT NULL,
  	"score" numeric DEFAULT 5 NOT NULL,
  	"text" varchar NOT NULL,
  	"work_id" integer,
  	"published" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "faq_topics_questions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar NOT NULL,
  	"answer" varchar NOT NULL
  );
  
  CREATE TABLE "faq_topics" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"title" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"role" "enum_users_role" DEFAULT 'artist' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"orders_id" integer,
  	"order_files_id" integer,
  	"portfolio_id" integer,
  	"products_id" integer,
  	"reviews_id" integer,
  	"faq_topics_id" integer,
  	"media_id" integer,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "home" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"showcase_slot1_id" integer,
  	"showcase_slot2_id" integer,
  	"showcase_slot3_id" integer,
  	"showcase_slot4_id" integer,
  	"showcase_slot5_id" integer,
  	"_status" "enum_home_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_home_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_showcase_slot1_id" integer,
  	"version_showcase_slot2_id" integer,
  	"version_showcase_slot3_id" integer,
  	"version_showcase_slot4_id" integer,
  	"version_showcase_slot5_id" integer,
  	"version__status" "enum__home_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "portfolio_page_pages" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"works_slot1_id" integer,
  	"works_slot2_id" integer,
  	"works_slot3_id" integer,
  	"works_slot4_id" integer,
  	"works_slot5_id" integer,
  	"works_slot6_id" integer,
  	"works_slot7_id" integer,
  	"works_slot8_id" integer,
  	"works_slot9_id" integer,
  	"works_slot10_id" integer
  );
  
  CREATE TABLE "portfolio_page" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_status" "enum_portfolio_page_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_portfolio_page_v_version_pages" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"works_slot1_id" integer,
  	"works_slot2_id" integer,
  	"works_slot3_id" integer,
  	"works_slot4_id" integer,
  	"works_slot5_id" integer,
  	"works_slot6_id" integer,
  	"works_slot7_id" integer,
  	"works_slot8_id" integer,
  	"works_slot9_id" integer,
  	"works_slot10_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_portfolio_page_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version__status" "enum__portfolio_page_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  CREATE TABLE "prices_easy_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "prices_medium_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "prices_hard_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "prices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"easy_title" varchar,
  	"easy_lead" varchar,
  	"easy_photo_id" integer,
  	"medium_title" varchar,
  	"medium_lead" varchar,
  	"medium_photo_id" integer,
  	"hard_title" varchar,
  	"hard_lead" varchar,
  	"hard_photo_id" integer,
  	"sketch_easy" numeric,
  	"sketch_medium" numeric,
  	"sketch_hard" numeric,
  	"painting_easy" numeric,
  	"painting_medium" numeric,
  	"painting_hard" numeric,
  	"case_note" varchar,
  	"delivery_note" varchar,
  	"_status" "enum_prices_status" DEFAULT 'draft',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "_prices_v_version_easy_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_prices_v_version_medium_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_prices_v_version_hard_points" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_prices_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"version_easy_title" varchar,
  	"version_easy_lead" varchar,
  	"version_easy_photo_id" integer,
  	"version_medium_title" varchar,
  	"version_medium_lead" varchar,
  	"version_medium_photo_id" integer,
  	"version_hard_title" varchar,
  	"version_hard_lead" varchar,
  	"version_hard_photo_id" integer,
  	"version_sketch_easy" numeric,
  	"version_sketch_medium" numeric,
  	"version_sketch_hard" numeric,
  	"version_painting_easy" numeric,
  	"version_painting_medium" numeric,
  	"version_painting_hard" numeric,
  	"version_case_note" varchar,
  	"version_delivery_note" varchar,
  	"version__status" "enum__prices_v_version_status" DEFAULT 'draft',
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean,
  	"autosave" boolean
  );
  
  ALTER TABLE "orders" ADD CONSTRAINT "orders_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders" ADD CONSTRAINT "orders_preview_id_order_files_id_fk" FOREIGN KEY ("preview_id") REFERENCES "public"."order_files"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "orders_rels" ADD CONSTRAINT "orders_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "orders_rels" ADD CONSTRAINT "orders_rels_order_files_fk" FOREIGN KEY ("order_files_id") REFERENCES "public"."order_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "portfolio" ADD CONSTRAINT "portfolio_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "products" ADD CONSTRAINT "products_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "reviews" ADD CONSTRAINT "reviews_work_id_portfolio_id_fk" FOREIGN KEY ("work_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "faq_topics_questions" ADD CONSTRAINT "faq_topics_questions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."faq_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_orders_fk" FOREIGN KEY ("orders_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_order_files_fk" FOREIGN KEY ("order_files_id") REFERENCES "public"."order_files"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_portfolio_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolio"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_products_fk" FOREIGN KEY ("products_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_reviews_fk" FOREIGN KEY ("reviews_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_faq_topics_fk" FOREIGN KEY ("faq_topics_id") REFERENCES "public"."faq_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_showcase_slot1_id_portfolio_id_fk" FOREIGN KEY ("showcase_slot1_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_showcase_slot2_id_portfolio_id_fk" FOREIGN KEY ("showcase_slot2_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_showcase_slot3_id_portfolio_id_fk" FOREIGN KEY ("showcase_slot3_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_showcase_slot4_id_portfolio_id_fk" FOREIGN KEY ("showcase_slot4_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "home" ADD CONSTRAINT "home_showcase_slot5_id_portfolio_id_fk" FOREIGN KEY ("showcase_slot5_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_showcase_slot1_id_portfolio_id_fk" FOREIGN KEY ("version_showcase_slot1_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_showcase_slot2_id_portfolio_id_fk" FOREIGN KEY ("version_showcase_slot2_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_showcase_slot3_id_portfolio_id_fk" FOREIGN KEY ("version_showcase_slot3_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_showcase_slot4_id_portfolio_id_fk" FOREIGN KEY ("version_showcase_slot4_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_showcase_slot5_id_portfolio_id_fk" FOREIGN KEY ("version_showcase_slot5_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot1_id_portfolio_id_fk" FOREIGN KEY ("works_slot1_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot2_id_portfolio_id_fk" FOREIGN KEY ("works_slot2_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot3_id_portfolio_id_fk" FOREIGN KEY ("works_slot3_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot4_id_portfolio_id_fk" FOREIGN KEY ("works_slot4_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot5_id_portfolio_id_fk" FOREIGN KEY ("works_slot5_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot6_id_portfolio_id_fk" FOREIGN KEY ("works_slot6_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot7_id_portfolio_id_fk" FOREIGN KEY ("works_slot7_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot8_id_portfolio_id_fk" FOREIGN KEY ("works_slot8_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot9_id_portfolio_id_fk" FOREIGN KEY ("works_slot9_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_works_slot10_id_portfolio_id_fk" FOREIGN KEY ("works_slot10_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_pages" ADD CONSTRAINT "portfolio_page_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."portfolio_page"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot1_id_portfolio_id_fk" FOREIGN KEY ("works_slot1_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot2_id_portfolio_id_fk" FOREIGN KEY ("works_slot2_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot3_id_portfolio_id_fk" FOREIGN KEY ("works_slot3_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot4_id_portfolio_id_fk" FOREIGN KEY ("works_slot4_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot5_id_portfolio_id_fk" FOREIGN KEY ("works_slot5_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot6_id_portfolio_id_fk" FOREIGN KEY ("works_slot6_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot7_id_portfolio_id_fk" FOREIGN KEY ("works_slot7_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot8_id_portfolio_id_fk" FOREIGN KEY ("works_slot8_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot9_id_portfolio_id_fk" FOREIGN KEY ("works_slot9_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_works_slot10_id_portfolio_id_fk" FOREIGN KEY ("works_slot10_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_v_version_pages" ADD CONSTRAINT "_portfolio_page_v_version_pages_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_portfolio_page_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prices_easy_points" ADD CONSTRAINT "prices_easy_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."prices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prices_medium_points" ADD CONSTRAINT "prices_medium_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."prices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prices_hard_points" ADD CONSTRAINT "prices_hard_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."prices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "prices" ADD CONSTRAINT "prices_easy_photo_id_media_id_fk" FOREIGN KEY ("easy_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prices" ADD CONSTRAINT "prices_medium_photo_id_media_id_fk" FOREIGN KEY ("medium_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "prices" ADD CONSTRAINT "prices_hard_photo_id_media_id_fk" FOREIGN KEY ("hard_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_prices_v_version_easy_points" ADD CONSTRAINT "_prices_v_version_easy_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_prices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_prices_v_version_medium_points" ADD CONSTRAINT "_prices_v_version_medium_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_prices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_prices_v_version_hard_points" ADD CONSTRAINT "_prices_v_version_hard_points_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_prices_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_prices_v" ADD CONSTRAINT "_prices_v_version_easy_photo_id_media_id_fk" FOREIGN KEY ("version_easy_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_prices_v" ADD CONSTRAINT "_prices_v_version_medium_photo_id_media_id_fk" FOREIGN KEY ("version_medium_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_prices_v" ADD CONSTRAINT "_prices_v_version_hard_photo_id_media_id_fk" FOREIGN KEY ("version_hard_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "orders_status_idx" ON "orders" USING btree ("status");
  CREATE INDEX "orders_product_idx" ON "orders" USING btree ("product_id");
  CREATE INDEX "orders_preview_idx" ON "orders" USING btree ("preview_id");
  CREATE INDEX "orders_updated_at_idx" ON "orders" USING btree ("updated_at");
  CREATE INDEX "orders_created_at_idx" ON "orders" USING btree ("created_at");
  CREATE INDEX "orders_rels_order_idx" ON "orders_rels" USING btree ("order");
  CREATE INDEX "orders_rels_parent_idx" ON "orders_rels" USING btree ("parent_id");
  CREATE INDEX "orders_rels_path_idx" ON "orders_rels" USING btree ("path");
  CREATE INDEX "orders_rels_order_files_id_idx" ON "orders_rels" USING btree ("order_files_id");
  CREATE INDEX "order_files_updated_at_idx" ON "order_files" USING btree ("updated_at");
  CREATE INDEX "order_files_created_at_idx" ON "order_files" USING btree ("created_at");
  CREATE UNIQUE INDEX "order_files_filename_idx" ON "order_files" USING btree ("filename");
  CREATE INDEX "portfolio__order_idx" ON "portfolio" USING btree ("_order");
  CREATE INDEX "portfolio_photo_idx" ON "portfolio" USING btree ("photo_id");
  CREATE INDEX "portfolio_updated_at_idx" ON "portfolio" USING btree ("updated_at");
  CREATE INDEX "portfolio_created_at_idx" ON "portfolio" USING btree ("created_at");
  CREATE INDEX "products__order_idx" ON "products" USING btree ("_order");
  CREATE INDEX "products_visible_idx" ON "products" USING btree ("visible");
  CREATE INDEX "products_photo_idx" ON "products" USING btree ("photo_id");
  CREATE INDEX "products_updated_at_idx" ON "products" USING btree ("updated_at");
  CREATE INDEX "products_created_at_idx" ON "products" USING btree ("created_at");
  CREATE INDEX "reviews__order_idx" ON "reviews" USING btree ("_order");
  CREATE INDEX "reviews_work_idx" ON "reviews" USING btree ("work_id");
  CREATE INDEX "reviews_updated_at_idx" ON "reviews" USING btree ("updated_at");
  CREATE INDEX "reviews_created_at_idx" ON "reviews" USING btree ("created_at");
  CREATE INDEX "faq_topics_questions_order_idx" ON "faq_topics_questions" USING btree ("_order");
  CREATE INDEX "faq_topics_questions_parent_id_idx" ON "faq_topics_questions" USING btree ("_parent_id");
  CREATE INDEX "faq_topics__order_idx" ON "faq_topics" USING btree ("_order");
  CREATE INDEX "faq_topics_updated_at_idx" ON "faq_topics" USING btree ("updated_at");
  CREATE INDEX "faq_topics_created_at_idx" ON "faq_topics" USING btree ("created_at");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_orders_id_idx" ON "payload_locked_documents_rels" USING btree ("orders_id");
  CREATE INDEX "payload_locked_documents_rels_order_files_id_idx" ON "payload_locked_documents_rels" USING btree ("order_files_id");
  CREATE INDEX "payload_locked_documents_rels_portfolio_id_idx" ON "payload_locked_documents_rels" USING btree ("portfolio_id");
  CREATE INDEX "payload_locked_documents_rels_products_id_idx" ON "payload_locked_documents_rels" USING btree ("products_id");
  CREATE INDEX "payload_locked_documents_rels_reviews_id_idx" ON "payload_locked_documents_rels" USING btree ("reviews_id");
  CREATE INDEX "payload_locked_documents_rels_faq_topics_id_idx" ON "payload_locked_documents_rels" USING btree ("faq_topics_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "home_showcase_showcase_slot1_idx" ON "home" USING btree ("showcase_slot1_id");
  CREATE INDEX "home_showcase_showcase_slot2_idx" ON "home" USING btree ("showcase_slot2_id");
  CREATE INDEX "home_showcase_showcase_slot3_idx" ON "home" USING btree ("showcase_slot3_id");
  CREATE INDEX "home_showcase_showcase_slot4_idx" ON "home" USING btree ("showcase_slot4_id");
  CREATE INDEX "home_showcase_showcase_slot5_idx" ON "home" USING btree ("showcase_slot5_id");
  CREATE INDEX "home__status_idx" ON "home" USING btree ("_status");
  CREATE INDEX "_home_v_version_showcase_version_showcase_slot1_idx" ON "_home_v" USING btree ("version_showcase_slot1_id");
  CREATE INDEX "_home_v_version_showcase_version_showcase_slot2_idx" ON "_home_v" USING btree ("version_showcase_slot2_id");
  CREATE INDEX "_home_v_version_showcase_version_showcase_slot3_idx" ON "_home_v" USING btree ("version_showcase_slot3_id");
  CREATE INDEX "_home_v_version_showcase_version_showcase_slot4_idx" ON "_home_v" USING btree ("version_showcase_slot4_id");
  CREATE INDEX "_home_v_version_showcase_version_showcase_slot5_idx" ON "_home_v" USING btree ("version_showcase_slot5_id");
  CREATE INDEX "_home_v_version_version__status_idx" ON "_home_v" USING btree ("version__status");
  CREATE INDEX "_home_v_created_at_idx" ON "_home_v" USING btree ("created_at");
  CREATE INDEX "_home_v_updated_at_idx" ON "_home_v" USING btree ("updated_at");
  CREATE INDEX "_home_v_latest_idx" ON "_home_v" USING btree ("latest");
  CREATE INDEX "_home_v_autosave_idx" ON "_home_v" USING btree ("autosave");
  CREATE INDEX "portfolio_page_pages_order_idx" ON "portfolio_page_pages" USING btree ("_order");
  CREATE INDEX "portfolio_page_pages_parent_id_idx" ON "portfolio_page_pages" USING btree ("_parent_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot1_idx" ON "portfolio_page_pages" USING btree ("works_slot1_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot2_idx" ON "portfolio_page_pages" USING btree ("works_slot2_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot3_idx" ON "portfolio_page_pages" USING btree ("works_slot3_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot4_idx" ON "portfolio_page_pages" USING btree ("works_slot4_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot5_idx" ON "portfolio_page_pages" USING btree ("works_slot5_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot6_idx" ON "portfolio_page_pages" USING btree ("works_slot6_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot7_idx" ON "portfolio_page_pages" USING btree ("works_slot7_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot8_idx" ON "portfolio_page_pages" USING btree ("works_slot8_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot9_idx" ON "portfolio_page_pages" USING btree ("works_slot9_id");
  CREATE INDEX "portfolio_page_pages_works_works_slot10_idx" ON "portfolio_page_pages" USING btree ("works_slot10_id");
  CREATE INDEX "portfolio_page__status_idx" ON "portfolio_page" USING btree ("_status");
  CREATE INDEX "_portfolio_page_v_version_pages_order_idx" ON "_portfolio_page_v_version_pages" USING btree ("_order");
  CREATE INDEX "_portfolio_page_v_version_pages_parent_id_idx" ON "_portfolio_page_v_version_pages" USING btree ("_parent_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot1_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot1_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot2_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot2_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot3_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot3_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot4_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot4_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot5_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot5_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot6_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot6_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot7_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot7_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot8_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot8_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot9_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot9_id");
  CREATE INDEX "_portfolio_page_v_version_pages_works_works_slot10_idx" ON "_portfolio_page_v_version_pages" USING btree ("works_slot10_id");
  CREATE INDEX "_portfolio_page_v_version_version__status_idx" ON "_portfolio_page_v" USING btree ("version__status");
  CREATE INDEX "_portfolio_page_v_created_at_idx" ON "_portfolio_page_v" USING btree ("created_at");
  CREATE INDEX "_portfolio_page_v_updated_at_idx" ON "_portfolio_page_v" USING btree ("updated_at");
  CREATE INDEX "_portfolio_page_v_latest_idx" ON "_portfolio_page_v" USING btree ("latest");
  CREATE INDEX "_portfolio_page_v_autosave_idx" ON "_portfolio_page_v" USING btree ("autosave");
  CREATE INDEX "prices_easy_points_order_idx" ON "prices_easy_points" USING btree ("_order");
  CREATE INDEX "prices_easy_points_parent_id_idx" ON "prices_easy_points" USING btree ("_parent_id");
  CREATE INDEX "prices_medium_points_order_idx" ON "prices_medium_points" USING btree ("_order");
  CREATE INDEX "prices_medium_points_parent_id_idx" ON "prices_medium_points" USING btree ("_parent_id");
  CREATE INDEX "prices_hard_points_order_idx" ON "prices_hard_points" USING btree ("_order");
  CREATE INDEX "prices_hard_points_parent_id_idx" ON "prices_hard_points" USING btree ("_parent_id");
  CREATE INDEX "prices_easy_easy_photo_idx" ON "prices" USING btree ("easy_photo_id");
  CREATE INDEX "prices_medium_medium_photo_idx" ON "prices" USING btree ("medium_photo_id");
  CREATE INDEX "prices_hard_hard_photo_idx" ON "prices" USING btree ("hard_photo_id");
  CREATE INDEX "prices__status_idx" ON "prices" USING btree ("_status");
  CREATE INDEX "_prices_v_version_easy_points_order_idx" ON "_prices_v_version_easy_points" USING btree ("_order");
  CREATE INDEX "_prices_v_version_easy_points_parent_id_idx" ON "_prices_v_version_easy_points" USING btree ("_parent_id");
  CREATE INDEX "_prices_v_version_medium_points_order_idx" ON "_prices_v_version_medium_points" USING btree ("_order");
  CREATE INDEX "_prices_v_version_medium_points_parent_id_idx" ON "_prices_v_version_medium_points" USING btree ("_parent_id");
  CREATE INDEX "_prices_v_version_hard_points_order_idx" ON "_prices_v_version_hard_points" USING btree ("_order");
  CREATE INDEX "_prices_v_version_hard_points_parent_id_idx" ON "_prices_v_version_hard_points" USING btree ("_parent_id");
  CREATE INDEX "_prices_v_version_easy_version_easy_photo_idx" ON "_prices_v" USING btree ("version_easy_photo_id");
  CREATE INDEX "_prices_v_version_medium_version_medium_photo_idx" ON "_prices_v" USING btree ("version_medium_photo_id");
  CREATE INDEX "_prices_v_version_hard_version_hard_photo_idx" ON "_prices_v" USING btree ("version_hard_photo_id");
  CREATE INDEX "_prices_v_version_version__status_idx" ON "_prices_v" USING btree ("version__status");
  CREATE INDEX "_prices_v_created_at_idx" ON "_prices_v" USING btree ("created_at");
  CREATE INDEX "_prices_v_updated_at_idx" ON "_prices_v" USING btree ("updated_at");
  CREATE INDEX "_prices_v_latest_idx" ON "_prices_v" USING btree ("latest");
  CREATE INDEX "_prices_v_autosave_idx" ON "_prices_v" USING btree ("autosave");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "orders" CASCADE;
  DROP TABLE "orders_rels" CASCADE;
  DROP TABLE "order_files" CASCADE;
  DROP TABLE "portfolio" CASCADE;
  DROP TABLE "products" CASCADE;
  DROP TABLE "reviews" CASCADE;
  DROP TABLE "faq_topics_questions" CASCADE;
  DROP TABLE "faq_topics" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "home" CASCADE;
  DROP TABLE "_home_v" CASCADE;
  DROP TABLE "portfolio_page_pages" CASCADE;
  DROP TABLE "portfolio_page" CASCADE;
  DROP TABLE "_portfolio_page_v_version_pages" CASCADE;
  DROP TABLE "_portfolio_page_v" CASCADE;
  DROP TABLE "prices_easy_points" CASCADE;
  DROP TABLE "prices_medium_points" CASCADE;
  DROP TABLE "prices_hard_points" CASCADE;
  DROP TABLE "prices" CASCADE;
  DROP TABLE "_prices_v_version_easy_points" CASCADE;
  DROP TABLE "_prices_v_version_medium_points" CASCADE;
  DROP TABLE "_prices_v_version_hard_points" CASCADE;
  DROP TABLE "_prices_v" CASCADE;
  DROP TYPE "public"."enum_orders_status";
  DROP TYPE "public"."enum_orders_level";
  DROP TYPE "public"."enum_portfolio_type";
  DROP TYPE "public"."enum_products_status";
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_home_status";
  DROP TYPE "public"."enum__home_v_version_status";
  DROP TYPE "public"."enum_portfolio_page_status";
  DROP TYPE "public"."enum__portfolio_page_v_version_status";
  DROP TYPE "public"."enum_prices_status";
  DROP TYPE "public"."enum__prices_v_version_status";`)
}

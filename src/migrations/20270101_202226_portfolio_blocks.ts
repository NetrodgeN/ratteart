import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_portfolio_page_blocks_tiles_layout" AS ENUM('mosaic', 'squares', 'big-square', 'landscapes', 'landscape-portrait', 'portraits', 'wide');
  CREATE TYPE "public"."enum__portfolio_page_blocks_v_tiles_layout" AS ENUM('mosaic', 'squares', 'big-square', 'landscapes', 'landscape-portrait', 'portraits', 'wide');
  CREATE TABLE "portfolio_page_blocks" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tiles_layout" "enum_portfolio_page_blocks_tiles_layout" DEFAULT 'mosaic',
  	"tiles_mirrored" boolean DEFAULT false,
  	"tiles_slot1_id" integer,
  	"tiles_crop1" jsonb,
  	"tiles_slot2_id" integer,
  	"tiles_crop2" jsonb,
  	"tiles_slot3_id" integer,
  	"tiles_crop3" jsonb,
  	"tiles_slot4_id" integer,
  	"tiles_crop4" jsonb,
  	"tiles_slot5_id" integer,
  	"tiles_crop5" jsonb
  );
  
  CREATE TABLE "_portfolio_page_blocks_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tiles_layout" "enum__portfolio_page_blocks_v_tiles_layout" DEFAULT 'mosaic',
  	"tiles_mirrored" boolean DEFAULT false,
  	"tiles_slot1_id" integer,
  	"tiles_crop1" jsonb,
  	"tiles_slot2_id" integer,
  	"tiles_crop2" jsonb,
  	"tiles_slot3_id" integer,
  	"tiles_crop3" jsonb,
  	"tiles_slot4_id" integer,
  	"tiles_crop4" jsonb,
  	"tiles_slot5_id" integer,
  	"tiles_crop5" jsonb,
  	"_uuid" varchar
  );
  
  ALTER TABLE "home" ADD COLUMN "showcase_crop1" jsonb;
  ALTER TABLE "home" ADD COLUMN "showcase_crop2" jsonb;
  ALTER TABLE "home" ADD COLUMN "showcase_crop3" jsonb;
  ALTER TABLE "home" ADD COLUMN "showcase_crop4" jsonb;
  ALTER TABLE "home" ADD COLUMN "showcase_crop5" jsonb;
  ALTER TABLE "_home_v" ADD COLUMN "version_showcase_crop1" jsonb;
  ALTER TABLE "_home_v" ADD COLUMN "version_showcase_crop2" jsonb;
  ALTER TABLE "_home_v" ADD COLUMN "version_showcase_crop3" jsonb;
  ALTER TABLE "_home_v" ADD COLUMN "version_showcase_crop4" jsonb;
  ALTER TABLE "_home_v" ADD COLUMN "version_showcase_crop5" jsonb;
  ALTER TABLE "portfolio_page_blocks" ADD CONSTRAINT "portfolio_page_blocks_tiles_slot1_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot1_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_blocks" ADD CONSTRAINT "portfolio_page_blocks_tiles_slot2_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot2_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_blocks" ADD CONSTRAINT "portfolio_page_blocks_tiles_slot3_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot3_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_blocks" ADD CONSTRAINT "portfolio_page_blocks_tiles_slot4_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot4_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_blocks" ADD CONSTRAINT "portfolio_page_blocks_tiles_slot5_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot5_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portfolio_page_blocks" ADD CONSTRAINT "portfolio_page_blocks_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."portfolio_page_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_portfolio_page_blocks_v" ADD CONSTRAINT "_portfolio_page_blocks_v_tiles_slot1_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot1_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_blocks_v" ADD CONSTRAINT "_portfolio_page_blocks_v_tiles_slot2_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot2_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_blocks_v" ADD CONSTRAINT "_portfolio_page_blocks_v_tiles_slot3_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot3_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_blocks_v" ADD CONSTRAINT "_portfolio_page_blocks_v_tiles_slot4_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot4_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_blocks_v" ADD CONSTRAINT "_portfolio_page_blocks_v_tiles_slot5_id_portfolio_id_fk" FOREIGN KEY ("tiles_slot5_id") REFERENCES "public"."portfolio"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_portfolio_page_blocks_v" ADD CONSTRAINT "_portfolio_page_blocks_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_portfolio_page_v_version_pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "portfolio_page_blocks_order_idx" ON "portfolio_page_blocks" USING btree ("_order");
  CREATE INDEX "portfolio_page_blocks_parent_id_idx" ON "portfolio_page_blocks" USING btree ("_parent_id");
  CREATE INDEX "portfolio_page_blocks_tiles_tiles_slot1_idx" ON "portfolio_page_blocks" USING btree ("tiles_slot1_id");
  CREATE INDEX "portfolio_page_blocks_tiles_tiles_slot2_idx" ON "portfolio_page_blocks" USING btree ("tiles_slot2_id");
  CREATE INDEX "portfolio_page_blocks_tiles_tiles_slot3_idx" ON "portfolio_page_blocks" USING btree ("tiles_slot3_id");
  CREATE INDEX "portfolio_page_blocks_tiles_tiles_slot4_idx" ON "portfolio_page_blocks" USING btree ("tiles_slot4_id");
  CREATE INDEX "portfolio_page_blocks_tiles_tiles_slot5_idx" ON "portfolio_page_blocks" USING btree ("tiles_slot5_id");
  CREATE INDEX "_portfolio_page_blocks_v_order_idx" ON "_portfolio_page_blocks_v" USING btree ("_order");
  CREATE INDEX "_portfolio_page_blocks_v_parent_id_idx" ON "_portfolio_page_blocks_v" USING btree ("_parent_id");
  CREATE INDEX "_portfolio_page_blocks_v_tiles_tiles_slot1_idx" ON "_portfolio_page_blocks_v" USING btree ("tiles_slot1_id");
  CREATE INDEX "_portfolio_page_blocks_v_tiles_tiles_slot2_idx" ON "_portfolio_page_blocks_v" USING btree ("tiles_slot2_id");
  CREATE INDEX "_portfolio_page_blocks_v_tiles_tiles_slot3_idx" ON "_portfolio_page_blocks_v" USING btree ("tiles_slot3_id");
  CREATE INDEX "_portfolio_page_blocks_v_tiles_tiles_slot4_idx" ON "_portfolio_page_blocks_v" USING btree ("tiles_slot4_id");
  CREATE INDEX "_portfolio_page_blocks_v_tiles_tiles_slot5_idx" ON "_portfolio_page_blocks_v" USING btree ("tiles_slot5_id");`)
  // Страницы из 10 ячеек works → два блока «Мозаика» с теми же работами на тех же местах, в черновиках и версиях
  // тоже. Сами ячейки остаются: их читает предыдущий образ при откате
  await db.execute(sql`
   INSERT INTO "portfolio_page_blocks" ("_order", "_parent_id", "id", "tiles_slot1_id", "tiles_slot2_id", "tiles_slot3_id", "tiles_slot4_id", "tiles_slot5_id")
   SELECT n, "id", substr(md5(random()::text || "id" || n), 1, 24),
     CASE n WHEN 1 THEN "works_slot1_id" ELSE "works_slot6_id" END, CASE n WHEN 1 THEN "works_slot2_id" ELSE "works_slot7_id" END, CASE n WHEN 1 THEN "works_slot3_id" ELSE "works_slot8_id" END, CASE n WHEN 1 THEN "works_slot4_id" ELSE "works_slot9_id" END, CASE n WHEN 1 THEN "works_slot5_id" ELSE "works_slot10_id" END
   FROM "portfolio_page_pages", generate_series(1, 2) AS n;
   INSERT INTO "_portfolio_page_blocks_v" ("_order", "_parent_id", "_uuid", "tiles_slot1_id", "tiles_slot2_id", "tiles_slot3_id", "tiles_slot4_id", "tiles_slot5_id")
   SELECT n, "id", substr(md5(random()::text || "id" || n), 1, 24),
     CASE n WHEN 1 THEN "works_slot1_id" ELSE "works_slot6_id" END, CASE n WHEN 1 THEN "works_slot2_id" ELSE "works_slot7_id" END, CASE n WHEN 1 THEN "works_slot3_id" ELSE "works_slot8_id" END, CASE n WHEN 1 THEN "works_slot4_id" ELSE "works_slot9_id" END, CASE n WHEN 1 THEN "works_slot5_id" ELSE "works_slot10_id" END
   FROM "_portfolio_page_v_version_pages", generate_series(1, 2) AS n;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "portfolio_page_blocks" CASCADE;
  DROP TABLE "_portfolio_page_blocks_v" CASCADE;
  ALTER TABLE "home" DROP COLUMN "showcase_crop1";
  ALTER TABLE "home" DROP COLUMN "showcase_crop2";
  ALTER TABLE "home" DROP COLUMN "showcase_crop3";
  ALTER TABLE "home" DROP COLUMN "showcase_crop4";
  ALTER TABLE "home" DROP COLUMN "showcase_crop5";
  ALTER TABLE "_home_v" DROP COLUMN "version_showcase_crop1";
  ALTER TABLE "_home_v" DROP COLUMN "version_showcase_crop2";
  ALTER TABLE "_home_v" DROP COLUMN "version_showcase_crop3";
  ALTER TABLE "_home_v" DROP COLUMN "version_showcase_crop4";
  ALTER TABLE "_home_v" DROP COLUMN "version_showcase_crop5";
  DROP TYPE "public"."enum_portfolio_page_blocks_tiles_layout";
  DROP TYPE "public"."enum__portfolio_page_blocks_v_tiles_layout";`)
}

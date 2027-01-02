import path from "node:path";
import { type MigrateDownArgs, type MigrateUpArgs, sql } from "@payloadcms/db-postgres";
import sharp from "sharp";

// Схема не меняется. У фото с поворотом в EXIF, загруженных до хука в Media.ts, ширина и высота записаны
// без поворота: берём из файла те, с которыми фото видно на сайте. Сами файлы не трогаем
export async function up({ db, payload }: MigrateUpArgs): Promise<void> {
  const { staticDir = "media" } = payload.collections.media.config.upload;
  const { rows } = await db.execute<{ id: number; filename: string }>(
    sql`SELECT "id", "filename" FROM "media" WHERE "filename" IS NOT NULL AND "width" IS NOT NULL`,
  );
  for (const { id, filename } of rows) {
    try {
      const { autoOrient, orientation = 1 } = await sharp(path.join(staticDir, filename)).metadata();
      // 2–4 — отражение и разворот на 180°: стороны те же
      if (orientation < 5) continue;
      await db.execute(
        sql`UPDATE "media" SET "width" = ${autoOrient.width}, "height" = ${autoOrient.height} WHERE "id" = ${id}`,
      );
    } catch (error) {
      // Из-за одного потерянного файла сервер не должен остаться незапущенным
      payload.logger.warn({ err: error, msg: `Размеры фото ${filename} не проверены` });
    }
  }
}

// Прежние размеры были ошибкой, возвращать нечего
export async function down(_args: MigrateDownArgs): Promise<void> {}

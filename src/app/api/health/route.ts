import { sql } from "@payloadcms/db-postgres";
import config from "@payload-config";
import { getPayload } from "payload";
import { answersInTime } from "@/lib/answersInTime";

/* Проверка здоровья для контейнера, CI и внешнего мониторинга: 200 и SHA версии, если база отвечает.
   Свой маршрут приоритетнее catch-all API Payload (src/app/(payload)/api/[...slug]) */
export const dynamic = "force-dynamic";

export async function GET() {
  const databaseAnswers = await answersInTime(async () => {
    const payload = await getPayload({ config });
    await payload.db.drizzle.execute(sql`SELECT 1`);
  }, 2000);
  return Response.json(
    // SHA задаёт образ (build-arg), читается при запуске
    { sha: process.env.GIT_SHA || "unknown" },
    { status: databaseAnswers ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

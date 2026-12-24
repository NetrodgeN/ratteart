import config from "@payload-config";
import { getPayload } from "payload";
import { answersInTime } from "@/lib/answersInTime";

/* Проверка здоровья для контейнера, CI и внешнего мониторинга: 200 и SHA версии, если база отвечает.
   Свой маршрут приоритетнее catch-all API Payload (src/app/(payload)/api/[...slug]) */
export const dynamic = "force-dynamic";

const TIMEOUT = 2000;
/* query_timeout у одного запроса pg понимает, а в @types/pg его нет */
const PROBE = { text: "SELECT 1", query_timeout: TIMEOUT };

export async function GET() {
  const databaseAnswers = await answersInTime(async () => {
    const payload = await getPayload({ config });
    // Брошенная по таймауту проверка не должна держать соединение пула: с query_timeout
    // pg отдаёт ошибку, и пул закрывает это соединение
    await payload.db.pool.query(PROBE);
  }, TIMEOUT);
  return Response.json(
    // SHA задаёт образ (build-arg), читается при запуске
    { sha: process.env.GIT_SHA || "unknown" },
    { status: databaseAnswers ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

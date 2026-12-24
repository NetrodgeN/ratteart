import { expect, test } from "./fixtures";

/* Проверка здоровья: её ждут контейнер, CI и внешний мониторинг. Ответ «база недоступна» (503)
   на общей базе тестов не воспроизвести — его проверяет smoke-тест образа */

test("/api/health отвечает 200 с SHA версии и не кэшируется", async ({ request }) => {
  const response = await request.get("/api/health");

  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  // Без GIT_SHA (локально и на dev-сервере CI) версия неизвестна
  expect(await response.json()).toEqual({ sha: "unknown" });
});

test("остальные маршруты /api по-прежнему обслуживает Payload", async ({ request }) => {
  const response = await request.get("/api/faq-topics?limit=1");

  expect(response.status()).toBe(200);
  expect(await response.json()).toHaveProperty("docs");
});

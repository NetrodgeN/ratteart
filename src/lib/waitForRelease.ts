/* Ждёт после деплоя, пока сайт не начнёт отдавать нужную версию. Запускает scripts/wait-release.js
   в CI, поэтому без «@/» и без зависимостей: Node читает этот файл без сборки */

export type ReleaseWait = { released: true } | { released: false; last: string };

/** Опрашивает SITE_URL/api/health, пока тот не ответит 200 с этим SHA или не выйдет timeout.
    Сбои по дороге не ошибка: пока сервер переключается, он может не отвечать */
export default async function waitForRelease(
  siteUrl: string,
  sha: string,
  { timeout = 180_000, interval = 5_000, requestTimeout = 10_000 } = {},
): Promise<ReleaseWait> {
  const url = new URL("/api/health", siteUrl);
  const deadline = Date.now() + timeout;
  let last = "нет ответа";
  while (Date.now() < deadline) {
    try {
      const limit = Math.max(1, Math.min(requestTimeout, deadline - Date.now()));
      const response = await fetch(url, { signal: AbortSignal.timeout(limit) });
      last = `${response.status}`;
      const body = (await response.json()) as { sha?: unknown };
      last = `${response.status}, SHA ${String(body.sha)}`;
      if (response.status === 200 && body.sha === sha) return { released: true };
    } catch {
      // Что ответил сайт, уже записано в last; обрыв или таймаут оставляют прошлый ответ
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
  return { released: false, last };
}

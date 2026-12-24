/* Ждёт после деплоя свою версию на сайте: node scripts/wait-release.js <адрес сайта> <SHA>.
   Запускает job deploy в CI; не дождался за ~3 минуты — код 1 */
import waitForRelease from "../src/lib/waitForRelease.ts";

const [siteUrl, sha] = process.argv.slice(2);
if (!siteUrl || !sha) {
  console.error("Использование: node scripts/wait-release.js <адрес сайта> <SHA>");
  process.exit(2);
}

const result = await waitForRelease(siteUrl, sha);
if (result.released) {
  console.log(`Сайт отвечает версией ${sha}`);
} else {
  console.error(`::error::Версия ${sha} не поднялась. Последний ответ /api/health: ${result.last}`);
  process.exitCode = 1;
}

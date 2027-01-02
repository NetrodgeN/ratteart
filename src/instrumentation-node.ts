import { startNotifications } from "./lib/telegramWorker";
import config from "@payload-config";
import { getPayload } from "payload";
import { initialAdmin, requireSettings } from "@/lib/startupSettings";

/** Запуск production: проверить настройки, применить миграции (prodMigrations в payload.config.ts),
    на базе без пользователей создать первого администратора. Иначе процесс завершается с ошибкой:
    Next после брошенной из register ошибки продолжал бы работать и отвечать 500 */
export default async function startProduction() {
  try {
    requireSettings(process.env);
    const payload = await getPayload({ config });
    startNotifications(payload);
    const { totalDocs } = await payload.count({ collection: "users" });
    if (totalDocs > 0) return;
    await payload.create({
      collection: "users",
      data: { ...initialAdmin(process.env), role: "admin" },
    });
    payload.logger.info("Создан первый администратор");
  } catch (error) {
    console.error("Сервер не запущен.", error);
    process.exit(1);
  }
}

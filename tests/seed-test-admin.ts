/* Создаёт (или обновляет) тестового админа для Playwright в локальной базе.
   Запуск: pnpm payload run tests/seed-test-admin.ts — делает globalSetup Playwright */
import config from "@payload-config";
import { getPayload } from "payload";

const email = process.env.TEST_ADMIN_EMAIL;
const password = process.env.TEST_ADMIN_PASSWORD;
if (!email || !password) throw new Error("Нет TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD в .env");
if (process.env.NODE_ENV === "production")
  throw new Error("Тестового админа нельзя создавать в production");

const payload = await getPayload({ config });
const { docs } = await payload.find({
  collection: "users",
  where: { email: { equals: email } },
  limit: 1,
});
if (docs[0]) {
  await payload.update({ collection: "users", id: docs[0].id, data: { password, role: "admin" } });
} else {
  await payload.create({ collection: "users", data: { email, password, role: "admin" } });
}
process.exit(0);

import {execSync} from "node:child_process";

/** Перед тестами создаём тестового админа — через него тесты проверяют, что заказ дошёл до базы */
export default function globalSetup() {
    execSync("pnpm payload run tests/seed-test-admin.ts", {stdio: "inherit"});
}

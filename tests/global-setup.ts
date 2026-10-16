import {execSync} from "node:child_process";

/** Перед тестами: стартовый контент (только в пустую базу) и тестовый админ — через него тесты проверяют заказы */
export default function globalSetup() {
    execSync("pnpm seed", {stdio: "inherit"});
    execSync("pnpm payload run tests/seed-test-admin.ts", {stdio: "inherit"});
}

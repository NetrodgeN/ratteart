/* next dev / next start на порту DEV_PORT (из окружения или .env, по умолчанию 8443).
   Из .env берём только порт: остальное читает сам Next со своим порядком .env-файлов */
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const file = existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")) : {};
process.argv.push("-p", process.env.DEV_PORT || file.DEV_PORT || "8443");
await import("next/dist/bin/next");

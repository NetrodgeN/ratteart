/* pnpm dev:test — dev-сервер с выдуманным номером счётчика (tests/counter.env), его ждут тесты Метрики.
   Не node --env-file: Next передаёт флаги node дочерним процессам через NODE_OPTIONS, а этот там запрещён */
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

Object.assign(process.env, parseEnv(readFileSync("tests/counter.env", "utf8")));
process.argv.push("dev");
await import("../scripts/next.js");

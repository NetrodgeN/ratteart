# Next standalone и Payload 3 в Docker: что нужно знать

Исследование к issue #85. Здесь только факты с источниками, выбора между вариантами нет.

Версии из `package.json`: `next ~16.4.6` (в lock-файле 16.4.6), `payload` и `@payloadcms/*` 3.94.0, `sharp` 0.35.5, `typescript ^7.0.2`, `pnpm@11.15.0`. Node берётся из `.node-version` (24.22.1), в `engines` указано `>=24.22.1`.

Помимо документации, 2026-12-21 сделана пробная сборка: во временную копию репозитория добавлен `output: "standalone"`, потом `next build` на Windows и `docker build` на `node:24.22.1-alpine` (Docker 29.6.2, 16 CPU, 16 ГБ). Ниже это «замер». В репозитории ничего не менялось: `next.config.ts` возвращён, временные образы удалены.

## 1. `output: "standalone"` и `withPayload`

- После `next build` появляется `.next/standalone`: внутри минимальный `server.js` и только трассированная часть `node_modules`. `public/` и `.next/static` туда **не копируются**, их кладут рядом вручную: `cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/`. Порт и адрес задаются переменными `PORT` и `HOSTNAME`. Источник: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`.
- В официальном Dockerfile от Payload (одинаковом в шаблонах `blank`, `with-postgres` и `website`) три стадии: `deps` → `builder` → `runner`. Базовый образ `node:24.22.3-alpine`, пользователь `nextjs` (uid 1001), запуск через `CMD HOSTNAME="0.0.0.0" node server.js`. В первой строке файла сказано: «you have to set `output: 'standalone'`». Источники: [templates/with-postgres/Dockerfile](https://github.com/payloadcms/payload/blob/main/templates/with-postgres/Dockerfile) и [Payload: Production Deployment → Docker](https://payloadcms.com/docs/production/deployment).
- В Next 16.4 `withPayload` (`node_modules/@payloadcms/next/dist/withPayload/withPayload.js`) делает с конфигом следующее:
  - добавляет в `serverExternalPackages` пакеты `graphql`, `drizzle-kit`, `drizzle-kit/api`, `sharp`, `libsql`, `pino` и другие;
  - добавляет `outputFileTracingExcludes['**/*']` для `drizzle-kit` и `drizzle-kit/api`, поэтому drizzle-kit **специально не попадает** в standalone;
  - при заданном `basePath` записывает его в `env.NEXT_BASE_PATH` (подробнее в разделе 7).
- Замер: после standalone-сборки на хосте все страницы отдали 200: `/`, `/prices`, `/faq`, `/portfolio`, `/shop`, `/order`, `/constructor`, `/admin/login`, `/api/media`. Обходные пути не понадобились. В старом обсуждении [payload#7310](https://github.com/payloadcms/payload/discussions/7310) («3.0 postgres — Next.js Standalone mode not possible») описана ранняя версия 3.0, к 3.94 проблема не воспроизводится.
- Ловушка: Next **копирует `.env` и `.env.production` в `.next/standalone`**, если они были в каталоге во время сборки (`node_modules/next/dist/build/index.js`, `writeStandaloneDirectory`). В репозитории нет `.dockerignore`, а `.env*` закрыт только в `.gitignore`. Значит, `COPY . .` в Docker-сборке занесёт локальный `.env` в итоговый образ. На замере `/app/.env` действительно оказался в образе.
- Ловушка: в `server.js` есть `process.chdir(__dirname)`, то есть рабочим каталогом процесса становится папка, где лежит `server.js` (`node_modules/next/dist/build/utils.js`, шаблон standalone-сервера). На это опираются пути загрузок (раздел 5).

## 2. importMap и ассеты админки

- Админка подключает `src/app/(payload)/admin/importMap.js` обычным `import` из `layout.tsx` и `admin/[[...segments]]/page.tsx`. Значит, importMap попадает в сборку как исходник и в рантайме отдельно не нужен. Файл должен быть актуальным **на момент `next build`**: его генерирует `pnpm generate:importmap` (см. AGENTS.md). В нём уже есть собственный компонент `MosaicField`.
- CSS и JS админки (в том числе `custom.scss`) собираются в `.next/static`. Чтобы админка работала, этот каталог нужно скопировать рядом с `server.js` (см. раздел 1).

## 3. sharp и нативные зависимости

- В sharp 0.35.5 нет install-скрипта. Бинарники приходят опциональными зависимостями `@img/sharp-<os>-<arch>` и `@img/sharp-libvips-<os>-<arch>`. Готовые сборки есть для Linux x64 и ARM64 на glibc ≥ 2.28 и musl ≥ 1.2.5. Источник: [sharp: Installation](https://sharp.pixelplumbing.com/install). Поэтому то, что в `pnpm-workspace.yaml` в `allowBuilds` указан только `esbuild`, sharp не мешает.
- Бинарник платформозависимый. pnpm ставит только пакеты под текущую ОС и libc: на Windows-машине есть лишь `@img/sharp-win32-x64`. Значит, `node_modules` или standalone, собранные на Windows, в Linux-образе работать не будут. Для установки под другую платформу у pnpm есть `supportedArchitectures` (см. там же).
- Трассировка libvips:
  - Известная ошибка: Turbopack терял libvips (`.so` загружается через `dlopen`, а не через `require`) и сервер падал с `ERR_DLOPEN_FAILED: libvips-cpp.so…`. С pnpm она проявляется жёстко, потому что нет WASM-фолбэка, который есть у npm. Источник: [next.js#97973](https://github.com/vercel/next.js/issues/97973). По сообщению при закрытии, исправлено в Next **16.3.0** (PR #94845). Проверено на 16.3.0, 16.4.3 и 16.5.0-canary.35, обход через `outputFileTracingIncludes` больше не нужен. Сторона sharp: [sharp#4567](https://github.com/lovell/sharp/issues/4567).
  - Замер в Docker (alpine, Next 16.4.6): в standalone попали `@img/sharp-linuxmusl-x64` и `@img/sharp-libvips-linuxmusl-x64/lib/libvips-cpp.so.8.18.7`, команда `import("sharp")` отработала (`vips 8.18.7`).
  - Замер на Windows: в standalone попал только `sharp-win32-x64-0.35.5.node` без `libvips-42.dll` и `libvips-cpp-8.18.7.dll`. Все страницы, которые инициализируют Payload, вернули 500 (`ERR_DLOPEN_FAILED`). Это довод собирать образ внутри Linux, а не переносить standalone, собранный на Windows.
- Payload требует передавать `sharp` в конфиг, иначе ресайз картинок не работает ([Payload: Uploads](https://payloadcms.com/docs/upload/overview)). В `src/payload.config.ts` sharp передан. Так как sharp импортируется прямо в конфиге, он загружается при каждой инициализации Payload. Именно поэтому без libvips падала не только загрузка файлов, а все страницы с данными.
- Память: аллокатор glibc «unsuitable for long-running, multi-threaded processes», для него советуют jemalloc. На musl (alpine) этой проблемы нет ([sharp: Linux memory allocator](https://sharp.pixelplumbing.com/install#linux-memory-allocator)). Next ссылается на ту же рекомендацию для Image Optimization (`node_modules/next/dist/docs/01-app/02-guides/self-hosting.md`).
- Другие нативные модули в standalone на замере не нашлись. `pg` 8.20 написан на чистом JS, `pg-native` вырезан `IgnorePlugin` в `withPayload`. Официальный Dockerfile ставит `libc6-compat` на стадии `deps` (alpine).

## 4. Нужна ли база при сборке

- Payload: базе нужна сборка только из-за SSG. Если у маршрута с Local API стоит `export const dynamic = 'force-dynamic'`, `next build` к базе не обращается. Другой путь: `next build --experimental-build-mode compile`. Источник: [Payload: Building without a DB connection](https://payloadcms.com/docs/production/building-without-a-db-connection).
- Что в проекте: `force-dynamic` стоит у `/`, `/faq`, `/portfolio`, `/prices`, `/shop`. `/order` динамический из-за `searchParams`. `/admin` и `/api` тоже динамические. Статически собираются `/constructor`, `/privacy`, `/ui-kit` и `/_not-found` (`global-not-found.tsx`), и Payload они не вызывают. Таблица маршрутов на замере: `ƒ` у `/`, `/admin/[[...segments]]`, `/api/[...slug]`, `/faq`, `/order`, `/portfolio`, `/prices`, `/shop`; `○` у остальных.
- Подтверждения:
  - CI собирает без Postgres: job `typecheck-build` в `.github/workflows/ci.yml` делает `cp .env.example .env` и `pnpm build`, сервиса базы у job нет. В комментарии сказано: «сборке база не нужна».
  - Docker-сборка из замера прошла внутри контейнера, где `127.0.0.1:5433` недоступен.
- Чтобы подключиться к базе и подписывать токены, в рантайме нужны `DATABASE_URL` и `PAYLOAD_SECRET` (`src/payload.config.ts`). Payload советует задавать переменные при деплое ([Production Deployment → Docker](https://payloadcms.com/docs/production/deployment)).

## 5. Миграции

- Сейчас в репозитории нет `src/migrations`. Это блокер из `docs/deploy.md`: таблицы создаёт только dev-режим (`push`).
- **`prodMigrations`.** В адаптер передают индекс сгенерированных миграций, и Payload применяет недостающие «in production only… before completing the initialization». Режим рассчитан на долгоживущие серверы и контейнеры ([Payload: Migrations](https://payloadcms.com/docs/database/migrations)). Подробности по коду:
  - Условие в `@payloadcms/db-postgres/dist/connect.js`: `process.env.NODE_ENV === 'production' && this.prodMigrations`. Standalone `server.js` сам выставляет `NODE_ENV = 'production'`.
  - Миграции импортируются в конфиг, поэтому они компилируются в серверный бандл и есть в standalone без CLI.
  - Payload в Next инициализируется лениво, при первом `getPayload()`. В проекте это `src/lib/content.ts`, вызов на каждом запросе, а `instrumentation.ts` нет. Поэтому `prodMigrations` срабатывают на **первом запросе**, которому нужен Payload, а не в момент `node server.js`. Это вывод из кода, а не цитата из документации.
- **`payload migrate`.** Документация советует запускать его до сборки (`"ci": "payload migrate && pnpm build"`). При ошибке деплой отклоняется, поэтому пайплайну нужен доступ к базе ([Migrations](https://payloadcms.com/docs/database/migrations)).
- **CLI в standalone-образе не работает:**
  - `payload/bin.js` запускает `dist/bin/index.js` через `tsx` и читает TypeScript-конфиг `src/payload.config.ts`;
  - в standalone на замере от пакета `payload` остался только `dist` (103 КБ), а `bin.js`, `node_modules/.bin`, `tsx`, `drizzle-kit` и `src/` отсутствуют;
  - про это есть обсуждения [payload#16362](https://github.com/payloadcms/payload/discussions/16362) и [payload#7310](https://github.com/payloadcms/payload/discussions/7310). Мейнтейнеры там называют варианты: миграции на этапе сборки или CI, отказ от standalone, `payload.db.migrate()` в `onInit`, отдельный образ или контейнер для миграций и сида;
  - это касается и `pnpm seed` (`payload run src/seed/index.ts`) и `generate:*`: им нужен полный `node_modules` и исходники.
- **Ловушка «dev-строки»:**
  - Если базу хоть раз открыл Payload в dev-режиме с `push`, в `payload_migrations` появляется строка `batch: -1`. После этого `migrate()` (`@payloadcms/drizzle/dist/migrate.js` 3.94.0) спрашивает подтверждение через `prompts`, а при отказе или отмене вызывает `process.exit(0)`.
  - Без TTY команда зависает или завершается с кодом 0, ничего не выполнив. Флаг `--force-accept-warning` в 3.x для `migrate` игнорируется.
  - Issue [payload#19062](https://github.com/payloadcms/payload/issues/19062) открыт на 2026-12-21, PR с бэкпортом #19080 ждёт ревью.
  - `prodMigrations` вызывают тот же `migrate()`, так что подтверждение может появиться и при старте сервера.
  - В `connect.js` dev-push выполняется при условии `NODE_ENV !== 'production' && PAYLOAD_MIGRATING !== 'true' && push !== false`. Поэтому любой запуск Payload против прод-базы без `NODE_ENV=production` создаст эту строку, например `pnpm seed` из `docs/deploy.md`, шаг 5.
- Миграции, созданные локально, генерируются по dev-конфигу. Payload предупреждает, что прод-настройки могут не совпасть ([Migrations → Environment-specific](https://payloadcms.com/docs/database/migrations)).

## 6. `media/` и `media/orders/` как volume

- В `src/collections/Media.ts` указано `staticDir: "media"`, в `src/collections/OrderFiles.ts` указано `staticDir: "media/orders"`. Оба пути относительные.
- По документации относительный `staticDir` считается «relative to the directory that contains your config» ([Uploads](https://payloadcms.com/docs/upload/overview)). Но код 3.94.0 путь не резолвит:
  - `collections/config/sanitize.js` подставляет только slug по умолчанию;
  - `uploads/generateFileData.js` вызывает `fs.mkdir(staticPath)` и пишет в `${staticPath}/${filename}`;
  - `uploads/endpoints/getFile.js` вызывает `path.resolve(fileDir)`.

  Значит, относительный путь фактически считается от `process.cwd()`. В dev это корень проекта, что совпадает с `/media/` в `.gitignore`. В standalone это каталог `server.js` из-за `chdir` (раздел 1). При раскладке из официального Dockerfile (`WORKDIR /app`, `server.js` в `/app`) файлы окажутся в `/app/media` и `/app/media/orders`.
- `media/orders` вложен в `media`, поэтому один volume на `media` покрывает обе коллекции.
- Payload сам создаёт `staticDir` (`fs.mkdir`, `recursive`). Если процесс работает не от root (в официальном Dockerfile это `nextjs`, uid 1001), смонтированный каталог должен быть доступен этому uid на запись.
- Payload прямо пишет, что на эфемерной ФС загрузки «only last until the server restarts». Альтернатива volume: облачные адаптеры хранилища ([Production Deployment](https://payloadcms.com/docs/production/deployment)).
- Бэкап `media/` уже описан в `docs/deploy.md` (шаг 9).

## 7. `PUBLIC_URL` → `basePath`: что фиксируется при сборке

- `next.config.ts` читает `process.env.PUBLIC_URL` и задаёт из него `basePath` и `env.BASE_PATH`. Этот `BASE_PATH` используется в `src/lib/asset.ts`.
- Next: basePath «must be set at build time and cannot be changed without re-building as the value is inlined in the client-side bundles» (`.../next-config-js/basePath.md`). Значения из `env` заменяются при сборке (`.../next-config-js/env.md`).
- Весь `nextConfig` сериализуется в `server.js` (`const nextConfig = {...}`, `node_modules/next/dist/build/utils.js`). На замере в `server.js` было `"basePath":""`. Поэтому `PUBLIC_URL`, заданный при запуске контейнера, ни на что не влияет: значение берётся на стадии `next build`, то есть в `docker build`.
- `withPayload` вдобавок кладёт basePath в `env.NEXT_BASE_PATH`, и он тоже инлайнится. Так basePath узнаёт админка Payload.
- Если `PUBLIC_URL` передаётся в образ как `ARG`, его значение входит в образ. Значит, образ, собранный для корня домена, не подойдёт для подкаталога, и наоборот. Next пишет то же про `NEXT_PUBLIC_*` и «single Docker image to multiple environments» (`.../02-guides/environment-variables.md`).

## 8. Память при сборке и в рантайме

Официальных цифр нет ни у Next, ни у Payload. Next даёт только советы (`.../02-guides/memory-usage.md`):

- шаг «Running TypeScript» «may require a lot of memory»;
- `experimental.webpackMemoryOptimizations` работает только для webpack;
- `--experimental-debug-memory-usage` выводит расход памяти по ходу сборки;
- `experimental.preloadEntriesOnStart: false` снижает память **при старте** сервера.

Замер (Next 16.4.6 на Turbopack, TypeScript 7):

| Условия | Результат |
|---|---|
| Windows, хост 16 CPU, без лимита | сборка ~9 с; пик node-процессов ~3,1 ГБ (3,7 ГБ минус ~0,56 ГБ фоновых node) |
| Docker, `--memory=4g`, `--cpus=2` | успех, пик 2,06 ГиБ |
| Docker, `--memory=3g`, cpuset 2 ядра | успех, пик 2,27 ГиБ, ~25 с |
| Docker, `--memory=2g`, cpuset 2 ядра (3 прогона) | **OOM-kill (exit 137)** на шаге «Running TypeScript», пик перед kill 1,5–1,9 ГиБ |
| Docker, `--memory=2g`, cpuset 1 ядро | **OOM-kill** |

Оговорка: внутри контейнера Next видел все 16 ядер хоста («Collecting page data using 15 workers»). Число воркеров берётся из числа CPU, а `--cpus` и `--cpuset-cpus` его не меняли. Поэтому на настоящей 2-vCPU машине пик может быть ниже. Сам шаг TypeScript в CI выключать нельзя: AGENTS.md запрещает `typescript.ignoreBuildErrors`.

В `docs/deploy.md` записан минимум «2 ГБ ОЗУ + swap 2 ГБ» и вариант «собирать локально или в CI» на случай нехватки памяти.

Рантайм (Docker, alpine, standalone): ~68 МиБ сразу после старта и ~174 МиБ после прохода по всем страницам и админке (`docker stats`). Next держит модули страниц в памяти и не выгружает их, так что со временем объём растёт до суммы всех страниц (`memory-usage.md`, Preloading Entries). На Windows-хосте процесс `server.js` занимал ~134 МБ (working set).

## 9. Размер образа

Замер, раскладка как в официальном Dockerfile, `node:24.22.1-alpine`:

- `/app` в образе (standalone, `.next/static`, `public`) ≈ **64 МБ**. Из них standalone ~41 МБ, в том числе `node_modules` ~26 МБ, `.next/static` 3,6 МБ, `public` 1,4 МБ (по Windows-сборке).
- Итоговый образ: **330 МБ** по `docker images` и **~82 МБ** по `docker image inspect .Size` (сжатый контент). Основная часть приходится на базовый `node:alpine`.
- Для сравнения: в официальном примере Next (`examples/with-docker`) базовый образ `node:24.13.0-slim` на Debian/glibc, а не alpine ([next.js/examples/with-docker](https://github.com/vercel/next.js/tree/canary/examples/with-docker)). У glibc-образа другой размер, и для него действует совет sharp про аллокатор (раздел 3).

## 10. Особенности проекта

- Нет `.dockerignore`: `.env`, `node_modules`, `.next`, `media/`, `reports/` и `test-results/` попадут в контекст сборки. `.env` дополнительно копируется в standalone (раздел 1).
- `experimental.serverActions.bodySizeLimit: "12mb"` в `next.config.ts` попадает в сериализованный конфиг `server.js`. В `docs/deploy.md` ещё написано «8 МБ» и `max_size 10MB` для Caddy, то есть меньше текущего лимита в 12 МБ.
- Rate limit в `actions.ts` хранится в памяти процесса и сбрасывается при каждом перезапуске контейнера. Ключ берётся из `x-real-ip` (`docs/deploy.md`, блокеры).
- `onInit: publishPagesFromBeforeDrafts` пишет в базу при каждой инициализации Payload, то есть на первом запросе после старта.
- `next.config.ts` ставит `turbopack.root = path.resolve(dirname)`. Отдельный `outputFileTracingRoot` не задан, корень трассировки совпадает с проектом, монорепо нет.
- Без email-адаптера Payload пишет в лог `WARN: No email adapter provided` (замечено на старте контейнера).
- Admin-панель и `/api` в standalone отвечают по тем же путям с учётом basePath. `src/app/(payload)` сгенерирован, его не правят (AGENTS.md).

## Источники

- Next 16.4.6, локальная документация: `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/output.md`, `basePath.md`, `env.md`; `01-app/02-guides/self-hosting.md`, `memory-usage.md`, `environment-variables.md`, `building.md`; `01-app/01-getting-started/17-deploying.md`
- Исходники Next 16.4.6: `node_modules/next/dist/build/index.js` (`writeStandaloneDirectory`), `node_modules/next/dist/build/utils.js` (шаблон `server.js`)
- Исходники Payload 3.94.0: `@payloadcms/next/dist/withPayload/withPayload.js`, `@payloadcms/db-postgres/dist/connect.js`, `@payloadcms/drizzle/dist/migrate.js`, `payload/bin.js`, `payload/dist/uploads/generateFileData.js`, `payload/dist/uploads/endpoints/getFile.js`, `payload/dist/collections/config/sanitize.js`
- [Payload: Production Deployment](https://payloadcms.com/docs/production/deployment) · [Building without a DB connection](https://payloadcms.com/docs/production/building-without-a-db-connection) · [Migrations](https://payloadcms.com/docs/database/migrations) · [Uploads](https://payloadcms.com/docs/upload/overview)
- [payload templates/with-postgres/Dockerfile](https://github.com/payloadcms/payload/blob/main/templates/with-postgres/Dockerfile) · [next.js examples/with-docker](https://github.com/vercel/next.js/tree/canary/examples/with-docker)
- [payload#7310](https://github.com/payloadcms/payload/discussions/7310) · [payload#16362](https://github.com/payloadcms/payload/discussions/16362) · [payload#19062](https://github.com/payloadcms/payload/issues/19062)
- [next.js#97973](https://github.com/vercel/next.js/issues/97973) · [sharp#4567](https://github.com/lovell/sharp/issues/4567) · [sharp: Installation](https://sharp.pixelplumbing.com/install)

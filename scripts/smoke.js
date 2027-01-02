/* Smoke-тест собранного образа: pnpm test:image <тег> <SHA>, одинаково локально и в CI (job image).
   Единственное место, где до релиза выполняется production-код. Нужен только Docker.
   Сценарии независимы (свои сеть, Postgres и контейнеры) и идут параллельно; в конце всё
   созданное удаляется. Порты на хосте случайные — ни с чем не пересекаются */
import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { promisify } from "node:util";

const [image, sha] = process.argv.slice(2);
if (!image || !sha) {
  console.error("Использование: node scripts/smoke.js <тег образа> <ожидаемый SHA>");
  process.exit(2);
}

const root = new URL("../", import.meta.url);
// Тот же список, что у sitemap: новая страница проверяется сама (Node читает .ts без сборки)
const { INDEXABLE_PAGES } = await import(new URL("src/lib/indexablePages.ts", root).href);
const nodeVersion = readFileSync(new URL(".node-version", root), "utf8").trim();
const migrations = readdirSync(new URL("src/migrations/", root))
  .filter((file) => file.endsWith(".ts") && file !== "index.ts")
  .map((file) => file.slice(0, -".ts".length))
  .toSorted();

const prefix = `chehole-smoke-${randomBytes(4).toString("hex")}`;
const run = promisify(execFile);
const docker = async (...args) =>
  (await run("docker", args, { maxBuffer: 16 * 1024 * 1024 })).stdout.trim();

function check(condition, message) {
  if (!condition) throw new Error(message);
}

/** Повторяет probe, пока он не вернёт значение */
async function until(what, probe, timeout = 60_000) {
  const deadline = Date.now() + timeout;
  for (;;) {
    const value = await probe();
    if (value) return value;
    check(Date.now() < deadline, `Не дождались: ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

const logs = async (name) => {
  const { stdout, stderr } = await run("docker", ["logs", name]);
  return stdout + stderr;
};

/** Всё, что ещё не убрано: по Ctrl+C удаляется вместе с тем, что не успело запуститься */
const environments = new Set();

/** Окружение сценария: сеть, пустой Postgres и контейнеры приложения; remove() удаляет всё своё */
async function environment(scenario) {
  const network = `${prefix}-${scenario}`;
  const database = `${network}-db`;
  const volume = `${network}-media`;
  const apps = [];

  const env = {
    network,
    database,
    volume,
    apps,
    /** Настройки production, с которыми приложение обязано запуститься */
    settings: {
      DATABASE_URL: `postgres://chehole:chehole@${database}:5432/chehole`,
      PAYLOAD_SECRET: randomBytes(32).toString("hex"),
      SITE_URL: "https://smoke.example.test",
      INITIAL_ADMIN_EMAIL: "smoke-admin@example.test",
      INITIAL_ADMIN_PASSWORD: randomBytes(16).toString("hex"),
    },
    /** Запускает контейнер образа; переменная со значением undefined не передаётся */
    async start(suffix, variables) {
      const name = `${network}-${suffix}`;
      apps.push(name);
      const flags = Object.entries(variables)
        .filter(([, value]) => value !== undefined)
        .flatMap(([key, value]) => ["-e", `${key}=${value}`]);
      await docker(
        "run",
        "-d",
        "--name",
        name,
        "--network",
        network,
        "-p",
        "127.0.0.1::3000",
        "-v",
        `${volume}:/app/media`,
        ...flags,
        image,
      );
      return name;
    },
    async remove() {
      // Каждый ресурс отдельно: чего-то могло не появиться, остальное всё равно удаляем
      await Promise.allSettled([...apps, database].map((name) => docker("rm", "-f", "-v", name)));
      await Promise.allSettled([docker("volume", "rm", volume)]);
      await Promise.allSettled([docker("network", "rm", network)]);
    },
  };

  environments.add(env);
  try {
    await docker("network", "create", network);
    await docker(
      "run",
      "-d",
      "--name",
      database,
      "--network",
      network,
      "-e",
      "POSTGRES_USER=chehole",
      "-e",
      "POSTGRES_PASSWORD=chehole",
      "postgres:17-alpine",
    );
    // -h: временный сервер инициализации слушает только сокет, по TCP отвечает уже настоящий
    await until("Postgres", () =>
      docker("exec", database, "pg_isready", "-h", "127.0.0.1", "-U", "chehole").then(
        () => true,
        () => false,
      ),
    );
  } catch (error) {
    await env.remove();
    throw error;
  }
  return env;
}

/** Ждёт, пока приложение ответит на /api/health, и возвращает его адрес */
async function ready(name) {
  const address = (await docker("port", name, "3000")).split("\n")[0];
  const url = `http://${address}`;
  await until("приложение отвечает на /api/health", async () => {
    const running = await docker("inspect", "-f", "{{.State.Running}}", name);
    check(running === "true", "Контейнер остановился, не начав отвечать");
    return fetch(`${url}/api/health`).then(
      (response) => response.ok,
      () => false,
    );
  });
  return url;
}

async function health(url) {
  const response = await fetch(`${url}/api/health`);
  return { status: response.status, ...(await response.json()) };
}

/** Картинка превью называется адресом из SITE_URL и открывается: настоящий JPEG, а не указатель LFS */
async function checkPreview(url, siteUrl, path, html) {
  const image = html.match(/<meta property="og:image" content="([^"]*)"/)?.[1];
  const expected = new URL("/link-preview.jpg", siteUrl).href;
  check(image === expected, `og:image ${path}: ${image}, а не ${expected}`);
  const response = await fetch(url + new URL(image).pathname);
  const bytes = Buffer.from(await response.arrayBuffer());
  const type = response.headers.get("content-type");
  check(
    response.ok && type === "image/jpeg" && bytes.subarray(0, 2).toString("hex") === "ffd8",
    `Картинка превью: ${response.status} ${type}, ${bytes.length} байт`,
  );
}

/** Адрес сайта берётся из SITE_URL при запуске: сборка его не знает */
async function checkAddress(url, siteUrl) {
  const home = await fetch(`${url}/`);
  const hsts = home.headers.get("strict-transport-security");
  check(hsts === "max-age=86400", `Strict-Transport-Security: ${hsts}`);

  // /constructor без данных из базы: Next мог бы построить её при сборке, с чужим адресом
  for (const path of ["/", "/constructor"]) {
    const response = path === "/" ? home : await fetch(url + path);
    const html = await response.text();
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    const expected = new URL(path, siteUrl).href;
    check(
      canonical && new URL(canonical).href === expected,
      `canonical ${path}: ${canonical}, а не ${expected}`,
    );
    await checkPreview(url, siteUrl, path, html);
  }

  const sitemap = await (await fetch(`${url}/sitemap.xml`)).text();
  const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
  check(
    locations.length > 0 && locations.every((location) => location.startsWith(`${siteUrl}/`)),
    `Адреса в sitemap.xml: ${locations.join(", ")}`,
  );
  const robots = await (await fetch(`${url}/robots.txt`)).text();
  check(robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`), `robots.txt: ${robots}`);
}

/** Все публичные страницы на пустой базе: 200, без undefined и NaN, пустых заголовков и битых картинок.
    Только серверная разметка: ошибки в браузере и отправку заявки smoke-тест не видит */
async function checkPages(url) {
  const problems = [];
  const images = new Set();
  for (const path of INDEXABLE_PAGES) {
    const response = await fetch(url + path);
    if (response.status !== 200) problems.push(`${path}: ответ ${response.status}`);
    // Без скриптов и ссылок на сборку: в данных React есть «$undefined», в именах файлов — что угодно
    const html = (await response.text()).replace(
      /<(script|style)\b[\s\S]*?<\/\1>|<link\b[^>]*>/g,
      "",
    );

    const junk = html.match(/.{0,60}\b(undefined|NaN)\b.{0,20}/);
    if (junk) problems.push(`${path}: «${junk[0]}»`);

    const headings = html.matchAll(/<(h[1-6]|legend|th|dt|dd|option)\b[^>]*>([\s\S]*?)<\/\1>/g);
    for (const [element, , content] of headings) {
      if (!content.replace(/<!--[\s\S]*?-->|<[^>]*>/g, "").trim()) {
        problems.push(`${path}: пустой ${element.slice(0, 80)}`);
      }
    }

    for (const [image] of html.matchAll(/<img\b[^>]*>/g)) {
      const source = image.match(/\ssrc="([^"]+)"/)?.[1];
      if (source) images.add(source.replaceAll("&amp;", "&"));
      else problems.push(`${path}: картинка без src ${image.slice(0, 80)}`);
    }
  }
  for (const source of images) {
    const response = await fetch(new URL(source, url));
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !type.startsWith("image/")) {
      problems.push(`картинка ${source}: ${response.status} ${type}`);
    }
  }
  // Все нарушения сразу: чинить по одному — это пересборка образа на каждое
  check(problems.length === 0, `Страницы на пустой базе:\n${problems.join("\n")}`);
}

/** Номер счётчика Метрики зашивается в клиентский код при сборке, а баннер и счётчик работают только в
    браузере: по серверной разметке о них не узнать. Смотрим в скрипты, которые отдают страницы: там
    номер читается как `Number(<значение>)||0`. Без номера это пусто, и ни баннера, ни запросов к Яндексу
    нет. Другой вид выражения после обновления сборщика — проверка падает, а не молчит */
async function checkCounter(url, counterId) {
  const scripts = new Set();
  for (const path of INDEXABLE_PAGES) {
    const html = await (await fetch(url + path)).text();
    check(!html.includes("mc.yandex"), `${path}: в разметке есть адрес Яндекса`);
    for (const [, source] of html.matchAll(/<script\b[^>]*?\ssrc="([^"]+)"/g)) scripts.add(source);
  }
  const code = await Promise.all(
    [...scripts].map(async (source) => (await fetch(new URL(source, url))).text()),
  );
  const value = counterId ? `"${counterId}"` : String.raw`(?:""|[\w$.]+\.env\.NEXT_PUBLIC_YM_ID)`;
  check(
    new RegExp(String.raw`Number\(${value}\)\|\|0`).test(code.join("\n")),
    counterId
      ? `В скриптах нет счётчика ${counterId}`
      : "Образ без NEXT_PUBLIC_YM_ID, а в скриптах не пустой номер счётчика: будут баннер и Метрика",
  );
}

/** Контейнер должен сам завершиться с ошибкой, в тексте которой названа причина */
async function refusesToStart(env, variables, reasons) {
  const app = await env.start("app", variables);
  await until(
    "контейнер завершается",
    async () => (await docker("inspect", "-f", "{{.State.Running}}", app)) === "false",
    30_000,
  );
  const code = await docker("inspect", "-f", "{{.State.ExitCode}}", app);
  check(code !== "0", "Контейнер завершился с кодом 0");
  const output = await logs(app);
  for (const reason of reasons) {
    check(output.includes(reason), `В логе нет «${reason}»`);
  }
}

/* Выполняется внутри образа: что в нём лежит */
const inspectFiles = `
  const { readdirSync, readFileSync } = require("node:fs");
  const files = readdirSync("/app", { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.parentPath + "/" + entry.name);
  console.log(JSON.stringify({
    node: process.versions.node,
    uid: process.getuid(),
    env: files.filter((file) => file.split("/").pop().startsWith(".env")),
    media: readdirSync("/app/media"),
    images: files.filter((file) => file.startsWith("/app/public/")).length,
    pointers: files.filter((file) => !file.includes("/node_modules/") &&
      readFileSync(file).subarray(0, 40).toString().startsWith("version https://git-lfs")),
  }));
`;

const scenarios = {
  async "содержимое образа"() {
    const files = JSON.parse(await docker("run", "--rm", image, "node", "-e", inspectFiles));
    const variables = JSON.parse(
      await docker("image", "inspect", "-f", "{{json .Config.Env}}", image),
    );
    const secrets = variables
      .map((line) => line.split("=", 1)[0])
      .filter((line) =>
        /^(DATABASE_URL|PAYLOAD_SECRET|SITE_URL|INITIAL_ADMIN_|TEST_ADMIN_|TELEGRAM_)/.test(line),
      );

    // Все нарушения сразу: чинить образ по одному — это пересборка на каждое
    const problems = [
      files.node !== nodeVersion && `Node ${files.node}, а в .node-version ${nodeVersion}`,
      files.uid === 0 && "процесс работает под root",
      files.env.length > 0 && `в образе лежат ${files.env.join(", ")}`,
      files.media.length > 0 && "в образ попали файлы из media/",
      files.images === 0 && "в образе нет файлов public/",
      files.pointers.length > 0 && `указатели Git LFS: ${files.pointers.join(", ")}`,
      secrets.length > 0 && `в образе заданы настройки: ${secrets.join(", ")}`,
    ].filter(Boolean);
    check(problems.length === 0, problems.join("; "));
  },

  /* Один Postgres на всю жизнь сервера: пустая база, работа, редеплой, падение базы */
  async "запуск на пустой базе"(env) {
    const app = await env.start("app", env.settings);
    const url = await ready(app);

    const up = await health(url);
    check(up.status === 200, `/api/health отвечает ${up.status}, а не 200`);
    check(up.sha === sha, `/api/health отдаёт SHA «${up.sha}», а не «${sha}»`);
    await until("HEALTHCHECK образа: healthy", async () => {
      return (await docker("inspect", "-f", "{{.State.Health.Status}}", app)) === "healthy";
    });

    const applied = await docker(
      "exec",
      env.database,
      "psql",
      "-U",
      "chehole",
      "-d",
      "chehole",
      "-tA",
      "-c",
      "SELECT name FROM payload_migrations ORDER BY name",
    );
    check(
      applied === migrations.join("\n"),
      `Применены миграции [${applied}], а в репозитории [${migrations.join(", ")}]`,
    );

    await checkAddress(url, env.settings.SITE_URL);
    await checkPages(url);
    // Образ для выката собирают с номером: тогда тот же номер задают и тесту
    await checkCounter(url, process.env.NEXT_PUBLIC_YM_ID);

    // Админка: страница входа со своими стилями и вход первым администратором
    const loginPage = await fetch(`${url}/admin/login`);
    check(loginPage.status === 200, `/admin/login отвечает ${loginPage.status}`);
    const stylesheet = (await loginPage.text()).match(/\/_next\/static\/[^"]+\.css/)?.[0];
    check(stylesheet, "Страница входа не ссылается на стили");
    check((await fetch(url + stylesheet)).ok, "Статика .next/static не отдаётся");

    const login = await fetch(`${url}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: env.settings.INITIAL_ADMIN_EMAIL,
        password: env.settings.INITIAL_ADMIN_PASSWORD,
      }),
    });
    check(login.status === 200, `Первый админ не вошёл: ${login.status}`);
    const { token, user } = await login.json();
    check(user.role === "admin", `Роль первого пользователя: ${user.role}`);
    // Без входа /admin тоже отвечает 200 (редирект внутри потока), поэтому ищем кнопку «Выйти»
    const dashboard = await fetch(`${url}/admin`, {
      headers: { Cookie: `payload-token=${token}` },
    });
    check(
      dashboard.ok && (await dashboard.text()).includes("/admin/logout"),
      "Админка не открылась после входа",
    );

    // Картинка из public/ настоящая; её же загружаем в админку
    const picture = await fetch(`${url}/mascot/avatar.png`);
    const png = Buffer.from(await picture.arrayBuffer());
    check(picture.ok && png.subarray(1, 4).toString() === "PNG", "public/ отдаёт не картинку");

    const form = new FormData();
    form.set("file", new Blob([png], { type: "image/png" }), "smoke.png");
    form.set("_payload", JSON.stringify({ alt: "Smoke-тест" }));
    const upload = await fetch(`${url}/api/media`, {
      method: "POST",
      headers: { Authorization: `JWT ${token}` },
      body: form,
    });
    check(upload.status === 201, `Загрузка файла: ${upload.status} ${await upload.clone().text()}`);
    const { doc } = await upload.json();
    await docker("exec", app, "test", "-f", `/app/media/${doc.filename}`).catch(() => {
      throw new Error(`Загруженный файл лёг не в /app/media: редеплой его потеряет`);
    });

    // Редеплой: новый контейнер с тем же томом, переменные первого админа уже убраны
    await docker("rm", "-f", app);
    const next = await env.start("redeploy", {
      ...env.settings,
      INITIAL_ADMIN_EMAIL: undefined,
      INITIAL_ADMIN_PASSWORD: undefined,
      TELEGRAM_NOTIFICATIONS_ENABLED: "true",
    });
    const nextUrl = await ready(next);
    const file = await fetch(nextUrl + doc.url);
    check(file.status === 200, `После пересоздания контейнера файл отдаётся с ${file.status}`);
    check(png.equals(Buffer.from(await file.arrayBuffer())), "Файл после пересоздания изменился");

    // На повторном запуске админ уже есть. Проверяем именно таймер, без запроса из формы.
    // Без реквизитов бота сеть не используется, попытка переносится на более позднее время.
    const query = (statement) =>
      docker(
        "exec",
        env.database,
        "psql",
        "-U",
        "chehole",
        "-d",
        "chehole",
        "-tA",
        "-c",
        statement,
      );
    await query(`INSERT INTO orders(id,name,consent_at) VALUES (123456,'E2E Telegram',now());
      INSERT INTO telegram_outbox(order_id,message) VALUES (123456,'E2E Telegram');`);
    await until(
      "обработчик Telegram после повторного запуска",
      async () =>
        (await query(
          "SELECT state FROM telegram_outbox WHERE order_id=123456 AND error='settings'",
        )) === "retry",
      35000,
    );

    await docker("stop", env.database);
    const down = await health(nextUrl);
    check(down.status === 503, `Без базы /api/health отвечает ${down.status}, а не 503`);
  },

  async "без SITE_URL не запускается"(env) {
    await refusesToStart(env, { ...env.settings, SITE_URL: undefined }, ["SITE_URL"]);
  },

  async "пустая база без первого админа"(env) {
    const variables = {
      ...env.settings,
      INITIAL_ADMIN_EMAIL: undefined,
      INITIAL_ADMIN_PASSWORD: undefined,
    };
    await refusesToStart(env, variables, ["INITIAL_ADMIN_EMAIL", "INITIAL_ADMIN_PASSWORD"]);
  },
};

async function cleanup() {
  await Promise.all([...environments].map((env) => env.remove()));
}
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => void cleanup().finally(() => process.exit(1)));
}

await docker("image", "inspect", image);
const started = Date.now();
const results = await Promise.all(
  Object.entries(scenarios).map(async ([title, scenario], index) => {
    let env;
    try {
      env = await environment(index);
      await scenario(env);
      console.log(`ok   ${title}`);
      return true;
    } catch (error) {
      console.error(`FAIL ${title}: ${error.message}`);
      // Логи контейнеров приложения — до удаления
      for (const name of env?.apps ?? []) console.error(await logs(name).catch(() => ""));
      return false;
    } finally {
      await env?.remove();
    }
  }),
);

const seconds = Math.round((Date.now() - started) / 1000);
console.log(`Smoke-тест за ${seconds} с: ${results.filter(Boolean).length} из ${results.length}`);
process.exitCode = results.every(Boolean) ? 0 : 1;

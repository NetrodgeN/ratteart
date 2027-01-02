import { test as base, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { type ConsentAnswer, createConsent } from "../src/lib/analyticsConsent";

export * from "@playwright/test";

declare global {
  interface Window {
    /** Вызовы подставного счётчика (fakeMetrika) */
    __ym?: unknown[][];
  }
}

/** Заголовки запроса тестового админа (токен — из tests/global-setup.ts) */
export const auth = () => ({
  headers: { Authorization: `JWT ${process.env.TEST_ADMIN_TOKEN}` },
});

const YANDEX = /^(https?|wss):\/\/([\w-]+\.)*mc\.yandex\.[a-z.]+\//;

/** Запросы к Яндексу не уходят, а на вопрос об аналитике заранее отвечено — баннер не мешает.
    Для контекстов из browser.newContext(): у фикстуры context это уже сделано */
export async function prepareAnalytics(
  context: BrowserContext,
  answer: ConsentAnswer | null = "declined",
) {
  await context.route(YANDEX, (route) => route.abort());
  if (!answer) return;
  // Только если ответа ещё нет: иначе перезагрузка отменяла бы то, что выбрано в тесте
  await context.addInitScript(
    (stored) => {
      if (!localStorage.getItem("analytics-consent"))
        localStorage.setItem("analytics-consent", stored);
    },
    JSON.stringify(createConsent(answer)),
  );
}

/** Для test.beforeAll в тестах счётчика. Сервер без тестового номера иначе виден только как таймаут
    в каждом тесте */
export async function requireCounter(browser: Browser) {
  const context = await browser.newContext();
  await prepareAnalytics(context, null);
  const page = await context.newPage();
  await page.goto("/");
  // Баннер есть, только когда счётчик встроен в код страницы
  const ready = await page
    .getByRole("region", { name: "Согласие на аналитику" })
    .waitFor({ timeout: 10_000 })
    .then(
      () => true,
      () => false,
    );
  await context.close();
  if (!ready)
    throw new Error(
      "Dev-сервер запущен без номера счётчика: нужен `pnpm dev:test`, а не `pnpm dev`",
    );
}

/** Запоминает global и возвращает функцию, которая публикует его прежним и восстанавливает черновик, если он был */
async function snapshotGlobal(baseURL: string, slug: string) {
  const url = `${baseURL}/api/globals/${slug}`;
  const read = async (query: string) => {
    const response = await fetch(`${url}?depth=0${query}`, auth());
    if (!response.ok) throw new Error(`Не удалось прочитать ${slug}: ${response.status}`);
    const {
      id: _id,
      createdAt: _c,
      updatedAt,
      globalType: _g,
      ...data
    } = (await response.json()) as Record<string, unknown>;
    return { updatedAt, data: data as { _status?: string } };
  };
  const write = async (query: string, data: object) => {
    const response = await fetch(`${url}${query}`, {
      method: "POST",
      headers: { ...auth().headers, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!response.ok)
      throw new Error(`Не удалось вернуть ${slug}: ${response.status} ${await response.text()}`);
  };
  const [published, latest] = await Promise.all([read(""), read("&draft=true")]);
  // На чистой базе (CI) записи ещё нет: статус «draft» у неё — значение по умолчанию, а updatedAt пуст
  const hadDraft = Boolean(latest.updatedAt) && latest.data._status === "draft";
  return async () => {
    // Публикация заодно убирает черновик теста. Статус — явно: без него поверх черновика Payload откажет
    await write("", { ...published.data, _status: "published" });
    if (hadDraft) await write("?draft=true", latest.data);
  };
}

/** Вместо tag.js — запись вызовов в window.__ym и следы, какие оставляет Метрика.
    Возвращает список запросов страницы к Яндексу */
export async function fakeMetrika(page: Page) {
  const requests: string[] = [];
  await page.route(YANDEX, (route) => {
    requests.push(route.request().url());
    return route.fulfill({
      contentType: "text/javascript",
      body: `const calls = (window.__ym = []);
        for (const args of window.ym.a) calls.push([...args]);
        window.ym = (...args) => calls.push(args);
        document.cookie = "_ym_uid=1; path=/";
        localStorage.setItem("_ym_uid", "1");`,
    });
  });
  return requests;
}

/* Индикатор Next dev overlay (кнопка в углу экрана) на телефоне перекрывает нижнее меню конструктора
   и перехватывает клики. Прячем его здесь, а не через devIndicators в next.config: тесты часто
   переиспользуют уже запущенный `pnpm dev`, и настройка сервера до них не доходит.
   Прячется весь <nextjs-portal>, вместе с оверлеем ошибок; ошибки и так роняют проверки тестов */
export const test = base.extend<{
  analyticsAnswer: ConsentAnswer | null;
  keepGlobal: (slug: string) => Promise<void>;
}>({
  /** Ответ, с которым приходит посетитель; null — ещё не отвечал (test.use) */
  analyticsAnswer: ["declined", { option: true }],
  /** await keepGlobal(slug) до правок: после теста global вернётся к прежнему, даже если тест упал по таймауту
      (request к тому времени закрыт, и finally в тесте не сработал бы). auto — чтобы возврат шёл последним,
      после закрытия страниц теста */
  keepGlobal: [
    async ({ baseURL }, provide) => {
      const restore = new Map<string, () => Promise<void>>();
      await provide(async (slug) => {
        if (!restore.has(slug)) restore.set(slug, await snapshotGlobal(baseURL!, slug));
      });
      for (const undo of restore.values()) await undo();
    },
    { auto: true, timeout: 15_000 },
  ],
  // provide, а не привычное use: иначе линтер принимает его за React-хук (rules-of-hooks)
  context: async ({ context, analyticsAnswer }, provide) => {
    await prepareAnalytics(context, analyticsAnswer);
    await context.addInitScript(() => {
      const hide = () => {
        const style = document.createElement("style");
        style.textContent = "nextjs-portal { display: none; }";
        document.documentElement.append(style);
      };
      if (document.documentElement) hide();
      else document.addEventListener("DOMContentLoaded", hide, { once: true });
    });
    await provide(context);
  },
});

/** Обе обязательные отметки под формой заказа */
export async function acceptConsents(page: Page) {
  await page.getByLabel(/Я ознакомился\(-ась\)/).check();
  await page.getByLabel(/Я даю согласие на обработку/).check();
}

import { test as base, type BrowserContext, type Page } from "@playwright/test";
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
export const test = base.extend<{ analyticsAnswer: ConsentAnswer | null }>({
  /** Ответ, с которым приходит посетитель; null — ещё не отвечал (test.use) */
  analyticsAnswer: ["declined", { option: true }],
  // provide, а не привычное use: иначе линтер принимает его за React-хук (rules-of-hooks)
  context: async ({ context, analyticsAnswer }, provide) => {
    await prepareAnalytics(context, analyticsAnswer);
    /* После заявки сайт сам открывает Telegram в новой вкладке (OrderHandoff). Перехватываем: лишних вкладок
       и запросов к t.me нет, а ссылку можно проверить в window.__telegramOpened. Возвращаем подобие вкладки —
       иначе сайт решит, что браузер её заблокировал */
    await context.addInitScript(() => {
      const open = window.open.bind(window);
      window.open = (url, ...rest) => {
        if (String(url).startsWith("https://t.me/")) {
          Object.assign(window, { __telegramOpened: String(url) });
          return { opener: null } as unknown as Window;
        }
        return open(url, ...rest);
      };
    });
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

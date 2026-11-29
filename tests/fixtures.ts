import { test as base } from "@playwright/test";

export * from "@playwright/test";

/* Индикатор Next dev overlay (кнопка в углу экрана) на телефоне перекрывает нижнее меню конструктора
   и перехватывает клики. Прячем его здесь, а не через devIndicators в next.config: тесты часто
   переиспользуют уже запущенный `pnpm dev`, и настройка сервера до них не доходит.
   Прячется весь <nextjs-portal>, вместе с оверлеем ошибок; ошибки и так роняют проверки тестов */
export const test = base.extend({
  // provide, а не привычное use: иначе линтер принимает его за React-хук (rules-of-hooks)
  context: async ({ context }, provide) => {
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

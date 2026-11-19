import {test as base} from "@playwright/test";

export * from "@playwright/test";

/* Индикатор Next dev overlay (кнопка в углу экрана) на телефоне перекрывает нижнее меню конструктора
   и перехватывает клики. Прячем его здесь, а не через devIndicators в next.config: тесты часто
   переиспользуют уже запущенный `pnpm dev`, и настройка сервера до них не доходит.
   Прячется весь <nextjs-portal>, вместе с оверлеем ошибок; ошибки и так роняют проверки тестов */
export const test = base.extend({
    // provide, а не привычное use: иначе линтер принимает его за React-хук (rules-of-hooks)
    context: async ({context}, provide) => {
        await context.addInitScript(() => {
            const hide = () => {
                const style = document.createElement("style");
                style.textContent = "nextjs-portal { display: none; }";
                document.documentElement.append(style);
            };
            if (document.documentElement) hide();
            else document.addEventListener("DOMContentLoaded", hide, {once: true});
        });
        await provide(context);
    },
});

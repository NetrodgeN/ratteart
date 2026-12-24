/* Цели Метрики. Наружу — только функции из goals: параметры они собирают сами из кода причины или
   места, поэтому введённое посетителем в цель передать нечем. Без согласия send() ничего не отправит */

import { send } from "@/lib/analyticsCounter";
import type { OrderErrorReason } from "@/lib/orderValidation";

const telegramPlaces = ["footer", "home", "faq", "handoff"] as const;
export type TelegramPlace = (typeof telegramPlaces)[number];

/** true — цель ушла счётчику. Ответа не ждём: переход сразу после клика он не задерживает */
const reach = (goal: string, params?: Record<string, string>) =>
  send("reachGoal", goal, ...(params ? [params] : []));

/** order_start этого заполнения уже ушёл. Живёт, пока не перезагрузят страницу: уход в конструктор
    и обратно не считается новым заполнением */
let orderStarted = false;

export const goals = {
  orderStart: () => {
    orderStarted ||= reach("order_start");
  },
  orderSubmit: () => {
    reach("order_submit");
    orderStarted = false;
  },
  orderError: (reason: OrderErrorReason) => reach("order_error", { reason }),
  constructorStart: () => reach("constructor_start"),
  constructorOrder: () => reach("constructor_order"),
  shopBuy: () => reach("shop_buy"),
  wantSimilar: () => reach("want_similar"),
  telegramClick: (place: TelegramPlace) => reach("telegram_click", { place }),
};

/** Клики по ссылкам с data-telegram-place, в том числе средней кнопкой (новая вкладка). Атрибутом, а не
    onClick: подвал, главная и «Вопросы» — серверные компоненты. Возвращает отписку */
export function trackTelegramClicks() {
  const onClick = (event: MouseEvent) => {
    if (event.button > 1 || !(event.target instanceof Element)) return;
    const value = event.target
      .closest("[data-telegram-place]")
      ?.getAttribute("data-telegram-place");
    const place = telegramPlaces.find((item) => item === value);
    if (place) goals.telegramClick(place);
  };
  document.addEventListener("click", onClick);
  document.addEventListener("auxclick", onClick);
  return () => {
    document.removeEventListener("click", onClick);
    document.removeEventListener("auxclick", onClick);
  };
}

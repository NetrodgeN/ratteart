/* Яндекс Метрика: единственный модуль, который о ней знает. Без NEXT_PUBLIC_YM_ID (его задаёт только
   production-сборка) и без согласия посетителя не делает ничего: код счётчика не загружается,
   запросов к Яндексу нет. Согласие — src/lib/analyticsConsent.ts, баннер — components/AnalyticsConsent */

import {
  type Consent,
  type ConsentAnswer,
  cookieDomains,
  createConsent,
  normalizeConsent,
} from "@/lib/analyticsConsent";
import { createBrowserStore } from "@/lib/browserStore";
import type { OrderField } from "@/lib/orderValidation";

const COUNTER_ID = Number(process.env.NEXT_PUBLIC_YM_ID) || 0;

export const analyticsAvailable = COUNTER_ID > 0;

export const consentStore = createBrowserStore<Consent | null>("analytics-consent", null, {
  keepUnsaved: true,
  normalize: normalizeConsent,
});

type Ym = {
  (...args: unknown[]): void;
  /** Очередь вызовов до загрузки tag.js и время вставки — как в коде счётчика Яндекса */
  a?: unknown[][];
  l?: number;
};

declare global {
  interface Window {
    ym?: Ym;
  }
}

/** Вызов счётчика. Наружу не отдаётся: новые виды данных добавляются функцией здесь, с проверкой согласия.
    Не бросает: сбой чужого кода не должен ломать клик или переход. false — вызов не принят */
function send(method: string, ...args: unknown[]) {
  try {
    if (!window.ym) return false;
    window.ym(COUNTER_ID, method, ...args);
    return true;
  } catch {
    return false;
  }
}

const accepted = () => analyticsAvailable && consentStore.get()?.answer === "accepted";

let started = false;

function startCounter() {
  if (started) return;
  started = true;
  const queue: Ym = (...args) => {
    (queue.a ??= []).push(args);
  };
  queue.l = Date.now();
  window.ym ??= queue;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://mc.yandex.ru/metrika/tag.js";
  document.head.append(script);
  // defer: просмотры отправляет только sendPageView, иначе первый задвоился бы
  // Что клиент ввёл или загрузил, Вебвизору не показывают классы ym-hide-content и ym-disable-keys
  send("init", {
    defer: true,
    webvisor: true,
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
  });
}

/** Последняя отправленная страница этой загрузки */
let viewed: { path: string; url: string } | undefined;

function sendPageView() {
  const { pathname: path, href: url } = window.location;
  if (viewed?.path === path) return;
  send("hit", url, { referer: viewed?.url ?? document.referrer, title: document.title });
  viewed = { path, url };
}

/** Всё, что Метрика оставила на этом домене (_ym*). Cookie на доменах Яндекса сайту не доступны */
function removeTraces() {
  for (const cookie of document.cookie.split("; ")) {
    const name = cookie.split("=")[0];
    if (!name.startsWith("_ym")) continue;
    for (const domain of cookieDomains(window.location.hostname)) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain && `; domain=${domain}`}`;
    }
  }
  for (const storage of ["localStorage", "sessionStorage"] as const) {
    try {
      Object.keys(window[storage])
        .filter((key) => key.startsWith("_ym"))
        .forEach((key) => window[storage].removeItem(key));
    } catch {
      // Хранилище недоступно — Метрика туда тоже не писала
    }
  }
}

/** Приводит счётчик в соответствие с ответом и отправляет просмотр текущей страницы, если он ещё не ушёл.
    Вызывают после ответа и после каждого перехода */
export function syncAnalytics() {
  if (!analyticsAvailable) return;
  // Флаг Яндекса: с true уже загруженный счётчик ничего не собирает и не ставит cookie
  Reflect.set(window, `disableYaCounter${COUNTER_ID}`, !accepted());
  if (accepted()) {
    startCounter();
    sendPageView();
  } else {
    viewed = undefined;
    // На каждой загрузке после отказа: выключаемый счётчик мог успеть записать что-то ещё
    if (consentStore.get()?.answer === "declined") removeTraces();
  }
}

/* Цели. Наружу — только функции из goals: параметры они собирают сами из кода причины или места,
   поэтому введённое посетителем в цель передать нечем */

/** Почему заявка не отправилась. field_* — поле, на котором остановила проверка */
export type OrderErrorReason =
  | `field_${OrderField}`
  | "design"
  | "references"
  | "product_taken"
  | "rate_limit"
  | "save_failed"
  | "network";

const telegramPlaces = ["footer", "home", "faq", "handoff"] as const;
export type TelegramPlace = (typeof telegramPlaces)[number];

/** true — цель ушла счётчику. Ответа не ждём: переход сразу после клика он не задерживает */
const reach = (goal: string, params?: Record<string, string>) =>
  accepted() && send("reachGoal", goal, ...(params ? [params] : []));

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

export function answerConsent(answer: ConsentAnswer) {
  consentStore.set(createConsent(answer));
  syncAnalytics();
}

/* «Настройки cookie» в подвале открывают баннер снова */
let settingsOpener: HTMLElement | null = null;
const listeners = new Set<() => void>();

export const settingsStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  get: () => settingsOpener,
  getServer: () => null,
  /** opener — кнопка, на которую вернуть фокус после ответа; null — закрыть */
  set(opener: HTMLElement | null) {
    settingsOpener = opener;
    listeners.forEach((listener) => listener());
  },
};

/* Счётчик Яндекс Метрики: вместе с analyticsGoals.ts — единственное, что о ней знает. Без
   NEXT_PUBLIC_YM_ID или согласия посетителя (analyticsState.ts) не делает ничего: код счётчика не
   загружается, запросов к Яндексу нет */

import { type ConsentAnswer, cookieDomains, createConsent } from "@/lib/analyticsConsent";
import { allowed, analyticsAvailable, consentStore, COUNTER_ID } from "@/lib/analyticsState";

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

/** Единственный вызов счётчика, согласие проверяется здесь. Новые виды данных добавляются функцией
    рядом или в analyticsGoals.ts. Не бросает: сбой чужого кода не должен ломать клик или переход.
    false — вызов не принят */
export function send(method: string, ...args: unknown[]) {
  try {
    if (!allowed() || !window.ym) return false;
    window.ym(COUNTER_ID, method, ...args);
    return true;
  } catch {
    return false;
  }
}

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
  Reflect.set(window, `disableYaCounter${COUNTER_ID}`, !allowed());
  if (allowed()) {
    startCounter();
    sendPageView();
  } else {
    viewed = undefined;
    // На каждой загрузке после отказа: выключаемый счётчик мог успеть записать что-то ещё
    if (consentStore.get()?.answer === "declined") removeTraces();
  }
}

export function answerConsent(answer: ConsentAnswer) {
  consentStore.set(createConsent(answer));
  syncAnalytics();
}

/* Сниппеты индексируемых страниц: заголовок и описание в поисковой выдаче. Соня правит их в админке
   (глобал «SEO», src/globals/Seo.ts), пустое поле заменяется текстом отсюда. Файл читает и конфиг
   Payload, поэтому импорты относительные */
import type { IndexablePage } from "./indexablePages";

export type Snippet = { title: string; description: string };

/** label — название страницы в админке, остальное — тексты по умолчанию.
    satisfies не даст добавить страницу в INDEXABLE_PAGES без них */
export const PAGE_SNIPPETS = {
  "/": {
    label: "Главная",
    title: "Кастомные чехлы",
    description:
      "Расписываю чехлы для телефонов вручную: по твоей идее, по эскизу или по макету из конструктора. Обсудим всё в Telegram.",
  },
  "/prices": {
    label: "Цены",
    title: "Цены · Кастомные чехлы",
    description:
      "Сколько стоит роспись чехла: уровни сложности, из чего складывается цена и что можно добавить.",
  },
  "/faq": {
    label: "Вопросы",
    title: "Вопросы · Кастомные чехлы",
    description: "Ответы на частые вопросы о том, как я расписываю чехлы и как сделать заказ.",
  },
  "/portfolio": {
    label: "Портфолио",
    title: "Портфолио · Кастомные чехлы",
    description:
      "Чехлы, которые я уже расписала вручную. Посмотри работы и выбери, что хочется себе.",
  },
  "/shop": {
    label: "Готовые чехлы",
    title: "Готовые чехлы · Кастомные чехлы",
    description:
      "Готовые чехлы, которые я уже расписала: не нужно ждать росписи. Выбирай и оставляй заявку.",
  },
  "/constructor": {
    label: "Конструктор",
    title: "Конструктор · Кастомные чехлы",
    description:
      "Загрузи картинку и посмотри, как она ляжет на чехол твоего телефона. Готовый макет можно отправить мне вместе с заказом.",
  },
  "/order": {
    label: "Заказ",
    title: "Заказ · Кастомные чехлы",
    description:
      "Заявка на роспись чехла: расскажи идею, приложи картинки-референсы или макет из конструктора.",
  },
  "/privacy": {
    label: "Политика конфиденциальности",
    title: "Политика конфиденциальности · Кастомные чехлы",
    description:
      "Какие персональные данные получает сайт, зачем они нужны, сколько хранятся и как попросить их удалить.",
  },
  "/consent": {
    label: "Согласие на обработку данных",
    title: "Согласие на обработку персональных данных · Кастомные чехлы",
    description:
      "Текст согласия на обработку персональных данных, которое даётся при заказе росписи чехла.",
  },
  "/cookies": {
    label: "Политика cookie",
    title: "Политика использования cookie · Кастомные чехлы",
    description:
      "Какие cookie и другие данные хранятся в браузере, как работает Яндекс Метрика и как от неё отказаться.",
  },
} as const satisfies Record<IndexablePage, Snippet & { label: string }>;

/** Ключи, которые не выводятся из адреса. «constructor» есть у любого объекта (Object.prototype),
    группа с таким именем читалась бы и без записи в базе */
const RENAMED = { "/": "home", "/constructor": "caseConstructor" } as const;

type KeyOf<Path extends IndexablePage> = Path extends keyof typeof RENAMED
  ? (typeof RENAMED)[Path]
  : Path extends `/${infer Name}`
    ? Name
    : never;

/** Имя группы полей страницы в глобале «SEO» */
export type SnippetKey = KeyOf<IndexablePage>;

export const snippetKey = <Path extends IndexablePage>(path: Path) =>
  ((RENAMED as Partial<Record<IndexablePage, string>>)[path] ?? path.slice(1)) as KeyOf<Path>;

export type StoredSnippets = Partial<
  Record<SnippetKey, { title?: string | null; description?: string | null }>
>;

/** Что показывать в поиске: поле из админки, а пустое (или из одних пробелов) — текст из кода */
export function resolveSnippet(path: IndexablePage, stored?: StoredSnippets): Snippet {
  const own = stored?.[snippetKey(path)];
  const fallback = PAGE_SNIPPETS[path];
  return {
    title: own?.title?.trim() || fallback.title,
    description: own?.description?.trim() || fallback.description,
  };
}

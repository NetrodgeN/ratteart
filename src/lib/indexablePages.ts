/* Страницы для поисковиков. Из этого списка строятся sitemap и правила индексации: всё, чего здесь нет,
   закрыто noindex (src/app/(site)/layout.tsx). Новую страницу добавляют сюда, задают ей тексты
   в src/lib/snippets.ts, вызывают в ней pageMetadata и создают миграцию: в глобале «SEO» появятся её поля */
export const INDEXABLE_PAGES = [
  "/",
  "/prices",
  "/faq",
  "/portfolio",
  "/shop",
  "/constructor",
  "/order",
  "/privacy",
  "/consent",
  "/cookies",
] as const;

export type IndexablePage = (typeof INDEXABLE_PAGES)[number];

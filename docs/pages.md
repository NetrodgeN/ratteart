# Публичные страницы: добавление, SEO, Live Preview

## Новая страница

1. `src/app/(site)/<путь>/page.tsx` возвращает только содержимое: шапку, `<main>` и подвал рисует `PageLayout`.
2. Путь — в `INDEXABLE_PAGES` (`src/lib/indexablePages.ts`). Из этого списка строятся sitemap и индексация, всё
   остальное закрыто `noindex`. Служебную страницу (как `/ui-kit`) в список не добавляют, шаги 3–5 ей не нужны.
3. Заголовок и описание по умолчанию — в `PAGE_SNIPPETS` (`src/lib/snippets.ts`). Соня меняет их в админке, глобал «SEO».
4. Страница экспортирует `generateMetadata = () => pageMetadata(path)` (`src/lib/pageMetadata.ts`): canonical,
   индексация и карточка ссылки.
5. Миграция: у глобала «SEO» появились поля новой страницы (`AGENTS.md`, «Database migrations»).
6. Страница открывается на пустой базе: ответ 200, без `undefined` и `NaN`, пустых заголовков и битых картинок.
   Незаполненный блок скрывается или показывает заглушку. Smoke-тест образа проверяет это сам, но только по HTML
   с сервера: ошибки в консоли браузера посмотри вручную.

Готово, когда страница есть в `/sitemap.xml`, а `pnpm test:unit` и `pnpm test tests/seo.spec.ts` проходят.

## Адреса и разметка

- Абсолютные адреса — только через `siteUrl()` (`src/lib/siteUrl.ts`) и только на запрос: при сборке `SITE_URL` нет,
  поэтому ничего, что зависит от адреса, нельзя строить заранее.
- Карточка ссылки (Open Graph) берёт тексты из того же сниппета. Картинка одна на все страницы:
  `public/link-preview.jpg`, 1200×630.
- JSON-LD — только `Organization` и `WebSite` на главной (`src/components/HomeJsonLd/`). `Product`, FAQ
  и `LocalBusiness` не добавляем намеренно, данные оператора туда не попадают.
- Юридические страницы собираются из `src/components/LegalPage/`, тексты лежат в коде страниц. Данные оператора
  выводят `getOperator` и `OperatorContact`.

## Live Preview

Глобалы страниц (`home`, `portfolio-page`, `prices`) редактируются с превью и черновиками. Чтобы добавить ещё один:

1. Оберни конфиг глобала в `withLivePreview(path, …)` (`src/globals/livePreview.ts`): черновики, права на чтение,
   обход бага Payload.
2. На странице читай черновик, только если `isPreview(searchParams)` (`src/lib/content.ts`) вернул `true`.
   Тогда же рендери `LivePreviewRefresh`.
3. Создай миграцию: появились таблицы версий.

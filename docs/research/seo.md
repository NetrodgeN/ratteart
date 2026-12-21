# SEO в Next 16.4 и требования Яндекса

Исследование к issue #86. Здесь только факты с источниками, решений нет. Версии: `next` 16.4.6, `payload` 3.94.0 (по `package.json` на `origin/dev`, коммит `de6ac91`). Документация Next взята из `node_modules/next/dist/docs/` этой версии, дальше путь сокращён до `docs/`. Где написано «вывод», это следствие из источников, не проверенное запуском.

## 1. Что даёт Next 16.4

### Metadata API

- Метаданные задаются статическим `export const metadata` или функцией `generateMetadata` в `layout.tsx` или `page.tsx`. Работает только в серверных компонентах. Источник: `docs/01-app/03-api-reference/04-functions/generate-metadata.md`.
- **Слияние неглубокое.** Объекты из сегментов маршрута сливаются по верхним ключам: если страница задаёт `openGraph`, весь `openGraph` из layout заменяется, а не дополняется. Документация советует общий объект из отдельного модуля и spread. Источник: там же, разделы «Merging», «Overwriting fields».
- **`title.template`.** Шаблон (`'%s | Acme'`) действует только на дочерние сегменты. При шаблоне обязателен `title.default`. `title.absolute` игнорирует шаблон. Источник: там же, раздел `title`.
- **`metadataBase`.** Это базовый URL для полей, которым нужен абсолютный адрес (`alternates.canonical`, `openGraph.images` и др.). Обычно его задают в корневом layout. Он может содержать путь (`https://acme.com/start/from/here`). Относительный путь без `metadataBase` даёт ошибку сборки. Путь, начинающийся с `/`, приклеивается к концу `metadataBase`, а не заменяет его путь. Источник: там же, разделы `metadataBase` и «URL Composition».
- **Без `metadataBase` вне Vercel.** OG-картинки получают базу `http://localhost:${PORT||3000}`: переменных `VERCEL_*` на нашем VPS нет. Источник: `node_modules/next/dist/lib/metadata/resolvers/resolve-url.js`, функции `createLocalMetadataBase` и `getSocialImageMetadataBaseFallback`.
- **`alternates.canonical`** выводит `<link rel="canonical">`; есть также `languages`, `media` и `types`. Источник: `generate-metadata.md`, раздел `alternates`.
- **`robots`** выводит `<meta name="robots">`; есть отдельный блок `googleBot`. Блока `yandex` в типах нет. Для произвольных `<meta>` есть поле `other`. Источник: там же, разделы `robots` и `other`.
- **`verification`** поддерживает ключ `yandex`, который выводит `<meta name="yandex-verification" content="…">`. Ключ `google` выводит `google-site-verification`. Источник: там же, раздел `verification`.
- **Стриминг метаданных** (с v15.2). Если `generateMetadata` асинхронная, теги могут прийти в `<body>` после начала ответа. Для «HTML-limited» ботов Next ждёт метаданные и кладёт их в `<head>`. Регулярка этих ботов включает `yandex`, `Google-*`, `Bingbot`, `vkShare`, `WhatsApp` и т. п. Основной `Googlebot` в неё не входит: Next считает, что он исполняет JS. Источники: `generate-metadata.md`, раздел «Streaming metadata»; `node_modules/next/dist/shared/lib/router/utils/html-bots.js`. Отключение: `htmlLimitedBots: /.*/` в `next.config`.
- **По умолчанию** Next всегда ставит `<meta charset>` и `<meta name="viewport">`. Источник: `generate-metadata.md`, раздел «Default Fields».
- **404.** Для ответов 404, включая `global-not-found.js`, Next сам добавляет `<meta name="robots" content="noindex">`. Если `notFound()` сработал уже после начала стрима, статус остаётся 200, но `noindex` всё равно вставляется. Источники: `docs/01-app/03-api-reference/03-file-conventions/not-found.md` (строки про noindex); `docs/01-app/02-guides/streaming.md`, раздел «Status codes».

### Файлы-конвенции: `robots.ts`, `sitemap.ts`, `opengraph-image`

- **`app/robots.txt` или `app/robots.ts`** кладут в **корень `app`**. Функция возвращает `MetadataRoute.Robots`: `rules` (`userAgent`, `allow`, `disallow`, `crawlDelay`, `other`), `sitemap`, `host`. Поле `other` добавлено в **v16.3.0** для нестандартных директив, и в документации прямо назван пример `Clean-param` (Yandex). Next не проверяет значения в `other`. По умолчанию это кэшируемый Route Handler, если в нём нет request-time API или dynamic config. Источник: `docs/01-app/03-api-reference/03-file-conventions/01-metadata/robots.md`.
- **`app/sitemap.xml` или `app/sitemap.ts`** возвращает `MetadataRoute.Sitemap`: `url`, `lastModified`, `changeFrequency`, `priority`, `images`, `videos`, `alternates`. Это тоже кэшируемый Route Handler. Для больших сайтов есть `generateSitemaps`. Источники: `docs/01-app/03-api-reference/03-file-conventions/01-metadata/sitemap.md`, `docs/01-app/03-api-reference/04-functions/generate-sitemaps.md`.
- **`opengraph-image` и `twitter-image`** бывают двух видов: файл (`.jpg`, `.png`, `.gif`) в сегменте маршрута или код (`.tsx`) с `ImageResponse` из `next/og`. Next сам ставит `og:image`, а также type, width и height. Предел размера: 8 МБ для OG, 5 МБ для Twitter, иначе сборка падает. Источник: `docs/01-app/03-api-reference/03-file-conventions/01-metadata/opengraph-image.md`.
- Обзор метаданных и OG-картинок: `docs/01-app/01-getting-started/14-metadata-and-og-images.md`.

### JSON-LD

- Next рекомендует рендерить обычный `<script type="application/ld+json">` в `layout.tsx` или `page.tsx`, а не через `next/script`. `JSON.stringify` не защищает от XSS, поэтому в примере `<` заменяют на `\u003c`. Для типов предложен пакет `schema-dts`. Для проверки: Google Rich Results Test и validator.schema.org. Источник: `docs/01-app/02-guides/json-ld.md`.

### basePath (`PUBLIC_URL` в `next.config.ts`)

- `basePath` задаётся при сборке и встраивается в клиентский бандл. `next/link` добавляет его сам, а `next/image` со строковым `src` нет. Источник: `docs/01-app/03-api-reference/05-config/01-next-config-js/basePath.md`. В проекте `basePath` пробрасывается в код через `env.BASE_PATH` (`next.config.ts`, `src/lib/asset.ts`).
- `metadataBase` basePath сам не учитывает: путь в нём нужно писать явно (документация допускает `https://acme.com/start/from/here`, см. выше). Абсолютные URL в `sitemap.ts`, `robots.ts` и JSON-LD тоже собираются вручную. Источник: `generate-metadata.md`, раздел `metadataBase`.
- Вывод: при непустом `basePath` все маршруты приложения, включая `robots.txt` и `sitemap.xml`, отдаются под префиксом (`/prefix/robots.txt`). А Яндекс ищет `robots.txt` только в корне хоста (см. п. 2). То же касается HTML-файла подтверждения прав в Вебмастере. Сейчас `docs/deploy.md` предполагает сайт в корне домена (`PUBLIC_URL` пустой).

### Заголовки ответа (`X-Robots-Tag`)

- В Next есть `headers()` в `next.config` и Proxy (бывший middleware). Ими можно отдать HTTP-заголовок для любого пути, в том числе не-HTML. Источники: `docs/01-app/03-api-reference/05-config/01-next-config-js/headers.md`, `docs/01-app/03-api-reference/03-file-conventions/proxy.md`. Payload-маршруты `(payload)/admin` и `(payload)/api` по метаданным сайта не проходят (у них свой root layout), а заголовки из `next.config` к ним применяются.

## 2. Яндекс (основная поисковая система)

### robots.txt

- Поддерживаются директивы `User-agent`, `Disallow`, `Allow`, `Sitemap`, `Clean-param`. Файл должен называться `robots.txt` и лежать в корне сайта. Размер до 500 КБ, ответ 200 OK, редирект допустим. Если файл не соответствует требованиям, сайт считается открытым для индексации. Источник: <https://yandex.ru/support/webmaster/ru/controlling-robot/robots-txt>.
- `Clean-param: p0[&p1…] [путь]` — межсекционная директива, её можно писать в любом месте файла. Она склеивает дубли, у которых отличаются только GET-параметры. Без пути правило действует на весь сайт. Если путь закрыт `Disallow`, приоритет у `Disallow`. Источник: <https://yandex.ru/support/webmaster/ru/robot-workings/clean-param>.
- Для дублей по GET-параметрам Яндекс советует `Clean-param`, а не `rel=canonical`. Canonical для Яндекса только рекомендация, цепочки canonical он не принимает. Большинство UTM-меток поиск отбрасывает сам. Источники: <https://yandex.ru/support/webmaster/ru/robot-workings/double.html>, <https://yandex.ru/support/webmaster/en/robot-workings/canonical>.
- **`Host`** не поддерживается с 2018 года. Главное зеркало задают 301-редиректом со страниц неглавного зеркала. Источник: <https://webmaster.yandex.ru/blog/301-redirekt-zamenit-direktivu-host-pri-vybore-glavnogo-zerkala>. Поле `host` в `MetadataRoute.Robots` у Next по-прежнему есть.
- **`Crawl-delay`** не учитывается с 22.02.2018. Скорость обхода задаётся в Вебмастере: «Индексирование → Скорость обхода». Источник: <https://webmaster.yandex.ru/blog/skorost-obkhoda-ili-ob-izmeneniyakh-v-uchete-direktivy-crawl-delay>.

### Метатеги и noindex

- Яндекс понимает в `<meta name="robots">` значения `noindex`, `nofollow`, `none`, `noarchive`, а также `index`, `follow`, `all`. В заголовке `X-Robots-Tag` — только `noindex`, `nofollow`, `none`, `noarchive`. `<meta name="yandex">` действует только на Яндекс и складывается с общим `robots`. Источник: <https://yandex.ru/support/webmaster/ru/controlling-robot/metatags>.
- «Если страница запрещена в файле robots.txt, то директива метатега или заголовка не действует» (там же). Google пишет то же: чтобы `noindex` сработал, страница не должна быть закрыта в robots.txt, иначе робот тег не увидит и URL может попасть в выдачу по внешним ссылкам. Источник: <https://developers.google.com/search/docs/crawling-indexing/block-indexing>.

### Sitemap

- Форматы XML (рекомендуется) и TXT. До 50 000 URL и 50 МБ без сжатия на файл, больше — через индексный файл. Кодировка UTF-8. Ссылки только на страницы того же домена, где лежит файл. Ответ 200, файл не должен быть закрыт в robots.txt. `priority` влияет на очерёдность обхода. Sitemap указывают в robots.txt или в Вебмастере в разделе «Файлы Sitemap». Попадание всех URL в выдачу не гарантируется. RSS и Atom как sitemap не принимаются. Источник: <https://yandex.ru/support/webmaster/ru/controlling-robot/sitemap>.
- Google (для сравнения) игнорирует `<priority>` и `<changefreq>` и использует `<lastmod>`, если он стабильно точный. Источник: <https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap>.

### Подтверждение прав в Вебмастере

- Способы: HTML-файл `yandex_<код>.html` в корне сайта (рекомендуемый), метатег в `<head>` главной страницы, TXT-запись DNS, а также через регистратора или CMS, если они это поддерживают. Варианты с `www` и без считаются разными сайтами. Проверка занимает до 24 часов. Яндекс периодически перепроверяет права, и если подтверждение пропало, права слетают. Источники: <https://yandex.ru/support/webmaster/en/service/rights>, <https://yandex.ru/dev/webmaster/doc/en/concepts/verification>.
- Метатег в Next ставится через `metadata.verification.yandex` (см. п. 1). HTML-файл можно положить в `public/`, но при непустом `basePath` он окажется не в корне (вывод из п. 1).

### Регион

- Регион задаётся в Вебмастере: «Представление в поиске → Региональность», шестерёнка в блоке «Вебмастер», выбор региона и ссылка на страницу с контактами. Обычно присваивается один регион. **Можно выбрать «Россия»**: для доставки по стране выбирают регион, который покрывает все регионы доставки, и на сайте должны быть указаны города доставки. Есть кнопка «Нет региона»: после модерации сайт получает статус «Не имеет региональной принадлежности», но это не исключает его из выдачи в регионах. Источник: <https://yandex.ru/support/webmaster/ru/site-geography/site-region.md>.
- На модерации проверяют, что контакты и информация о доставке видны на сайте, сайт доступен и не заражён. Рекомендуют полный адрес с индексом и телефон с кодом города, не картинкой. Модерация длится от нескольких дней до нескольких недель, изменение вступает в силу в течение двух недель (там же).
- Регион из Яндекс Бизнеса (бывший Справочник) присваивается автоматически по физическому адресу. Поменять его можно только через Бизнес (там же). Блог Яндекса: магазину с доставкой по стране можно присвоить «Россия» в Вебмастере. Регион определяется по фактическому адресу и контактам на сайте, а не по местоположению клиентов. Источник: <https://yandex.ru/blog/platon/regionalnost-voprosy-i-otvety>.
- PRODUCT.md: мастерская одной художницы, без офлайн-точки, общение и доставка через Telegram. Сейчас на сайте нет адреса и информации о доставке (`/privacy` — шаблон с плейсхолдерами).

### Микроразметка в Яндексе

- Общая справка по schema.org: Яндекс пропускает неподдерживаемую или ошибочную разметку. Разметка обрабатывается до двух недель. Её отсутствие не влияет на то, попадёт ли страница в поиск, а описание в выдаче задаётся метатегом `description`. Вводная страница описывает только microdata, JSON-LD на ней не упоминается. Источник: <https://yandex.ru/support/webmaster/ru/schema-org/intro-schema-org>.
- Темы, по которым Яндекс сейчас принимает данные через разметку или программы: «Адреса и организации», «Вопросы и ответы», «Программы», «Рефераты», «Фильмы». Рецепты — только для кулинарных сайтов. Для товаров есть отдельная программа «Товары и цены», и её сниппеты приоритетнее микроразметки. Источник: <https://yandex.ru/support/webmaster/ru/site-content/data-transmit.html>.
- **«Вопросы и ответы»** — партнёрская программа. Это сниппеты в мобильном поиске, и главное условие — «одна страница — один вопрос и ответы на него». Формат FAQ-списка на одной странице под это условие не подходит. Источник: <https://yandex.ru/support/webmaster/ru/questions/conditions>.
- **Товарный сниппет** — для «интернет-магазинов и маркетплейсов». Он строится из YML-фида, который загружают в кабинете Яндекс Товаров («Товарные фиды») или через API Вебмастера. Описания Product/Offer-разметки на этой странице нет. Источник: <https://yandex.ru/support/webmaster/ru/search-appearance/product.md>.
- **Исполнители услуг** — тоже через YML-фид, а не через разметку. Формат рассчитан на информационные сайты с предложениями многих исполнителей. Обязательны рейтинг, число отзывов и стаж. Источник: <https://yandex.ru/support/webmaster/ru/search-appearance/services.md>.
- Адрес организации в сниппете показывается, если организация есть в Яндекс Бизнесе или размечена Schema.org. Источник: <https://yandex.ru/support/webmaster/ru/site-geography/site-region.md>. Контакты можно передать и в Вебмастере («География сайта → Адреса и организации») или микроформатом hCard. Источник: <https://yandex.ru/support/webmaster/ru/hcard/markup-processing-rules.html>.
- Навигационные цепочки (BreadcrumbList) описаны отдельно: <https://yandex.ru/support/webmaster/ru/supported-schemas/navigation-links.html> (страница не читалась целиком). Сторонние SEO-блоги пишут, что Яндекс использует JSON-LD для хлебных крошек и вопросов-ответов, а для каталожной разметки обработку JSON-LD не гарантирует. В официальной справке я это не нашёл, считать непроверенным.
- Валидатор микроразметки: <https://webmaster.yandex.ru/tools/microtest/>, описание: <https://yandex.ru/support/webmaster/ru/yandex-indexing/validator.md>.

## 3. Google (вторичная поисковая система)

- Текущий список rich results Google: Article, Breadcrumb, Carousel, Course list, Dataset, Discussion forum, Education Q&A, Employer aggregate rating, Event, Image metadata, Job posting, Local business, Math solver, Movie, Organization, Product, Profile page, Q&A, Recipe, Review snippet, Software app, Speakable, Subscription/paywalled, Vacation rental, Video. Источник: <https://developers.google.com/search/docs/appearance/structured-data/search-gallery>.
- **FAQ rich results больше не показываются**: Google объявил об этом 08.05.2026 (с 07.05.2026), а 15.06.2026 удалил документацию. Источник: <https://developers.google.com/search/docs/appearance/structured-data/faqpage>.
- Подтверждение в Search Console метатегом: `metadata.verification.google` (см. п. 1).

## 4. Какие schema.org-типы соотносятся с сайтом (без выбора)

Определения из schema.org; применимость к поисковикам — по разделам 2 и 3.

| Тип | Что это по schema.org | Яндекс | Google |
| --- | --- | --- | --- |
| `Organization` | организация, в т. ч. ИП/самозанятый ([schema.org/Organization](https://schema.org/Organization)) | «Адреса и организации», адрес в сниппете | rich result Organization (лого, контакты) |
| `LocalBusiness` | подтип Organization и Place, «физический бизнес или филиал» ([schema.org/LocalBusiness](https://schema.org/LocalBusiness)) | регион и организации через Бизнес по физическому адресу | Local business ([документация](https://developers.google.com/search/docs/appearance/structured-data/local-business) требует `address`) |
| `Product` + `Offer` | товар и предложение с ценой и наличием ([schema.org/Product](https://schema.org/Product), [Offer](https://schema.org/Offer)) | товарный сниппет — через YML-фид для интернет-магазинов, не через разметку | Product snippet / merchant listing |
| `CreativeWork` / `VisualArtwork` | творческая работа; `VisualArtwork` — подтип для произведений изобразительного искусства ([schema.org/VisualArtwork](https://schema.org/VisualArtwork)) | отдельного формата выдачи нет | отдельного rich result нет; `ImageObject` → «Image metadata» |
| `FAQPage` | страница с вопросами и ответами ([schema.org/FAQPage](https://schema.org/FAQPage)) | программа QA требует «одна страница — один вопрос» | FAQ rich results отключены (2026) |
| `BreadcrumbList` | навигационная цепочка | поддерживается (см. выше) | Breadcrumb |
| `Service` | услуга ([schema.org/Service](https://schema.org/Service)) | исполнители — через YML-фид, формат для агрегаторов | отдельного rich result нет |

## 5. Как закрывать служебные разделы (факты о механизмах)

| Механизм | Что делает | Ограничение |
| --- | --- | --- |
| `Disallow` в robots.txt | робот не скачивает URL | `noindex` на странице тогда не читается; Google может показать URL без содержимого по внешним ссылкам (п. 2, Google block-indexing) |
| `<meta name="robots" content="noindex">` (`metadata.robots`) | страница не попадает в индекс | работает только для HTML и только если робот может скачать страницу |
| `X-Robots-Tag: noindex` (`headers()` в `next.config` или Proxy) | то же для любого ответа, включая JSON и картинки | Яндекс в заголовке понимает только `noindex`, `nofollow`, `none`, `noarchive` |

Факты о путях проекта, важные для выбора:

- `/admin` — админка Payload, у неё свой root layout `src/app/(payload)/layout.tsx`. По умолчанию Payload не ставит `robots` noindex: `@payloadcms/next/dist/utilities/meta.js` задаёт только title, icons, openGraph и `metadataBase`. Но `admin.meta` в `payload.config.ts` принимает любой Next `Metadata` (тип `MetaConfig = {…} & DeepClone<Metadata>` в `payload/dist/config/types.d.ts`), так что `robots` можно передать через него. Payload по умолчанию генерирует OG-картинки через `/api/og` (`defaultOGImageType: 'dynamic'`).
- `/api` — REST Payload. **Картинки сайта отдаются через `/api/media/file/<имя>`**: это URL по умолчанию для upload-коллекции `media` (`src/collections/Media.ts`, `staticDir: "media"`; `mediaUrl()` в `src/lib/content.ts` берёт `media.url`). Значит, `Disallow: /api` закроет роботам и картинки портфолио и витрины (Яндекс Картинки, рендеринг страницы у Google).
- `/ui-kit` — витрина компонентов, `metadata` есть только с `title`.
- **Экран успеха заказа отдельного URL не имеет**: это клиентское состояние на `/order` (`src/components/Order/Order.tsx`, `state.status === "success"` → `OrderHandoff`). Закрыть только его на уровне URL нельзя.
- `/privacy` — шаблон с плейсхолдерами (комментарий в `src/app/(site)/privacy/page.tsx`).
- GET-параметры сайта: `/order?product=<id>` (покупка с витрины), `/portfolio?work=<id>` (открыть работу), `?preview` на `/`, `/portfolio`, `/prices` (Live Preview: черновик видит только вошедший пользователь, остальным показывается обычная страница — `isPreview` в `src/lib/content.ts`). Значит, `?preview` у посетителя даёт дубль страницы. Это кандидаты для `Clean-param` или canonical.
- `/constructor` и `/order` — интерактивные клиентские страницы. `/order` сейчас с `description`.

## 6. Аудит текущих метаданных (`origin/dev`, `de6ac91`)

| Файл | title | description | прочее |
| --- | --- | --- | --- |
| `src/app/(site)/layout.tsx` | «Кастомные чехлы» (строка, без `template`) | есть | `lang="ru"`; нет `metadataBase`, `openGraph`, `verification`, `robots` |
| `src/app/(site)/page.tsx` (`/`) | **нет своего** → наследует «Кастомные чехлы» | наследует из layout | JSON-LD нет |
| `prices/page.tsx` | «Цены · Кастомные чехлы» | есть | — |
| `faq/page.tsx` | «Вопросы · Кастомные чехлы» | есть | — |
| `portfolio/page.tsx` | «Портфолио · Кастомные чехлы» | есть | — |
| `shop/page.tsx` | «Готовые чехлы · Кастомные чехлы» | есть | — |
| `order/page.tsx` | «Заказ · Кастомные чехлы» | есть | при `?product=` метаданные те же |
| `constructor/page.tsx` | «Конструктор · Кастомные чехлы» | есть | — |
| `privacy/page.tsx` | есть | **нет** (наследует общий) | шаблон |
| `ui-kit/page.tsx` | есть | **нет** (наследует общий) | нет `robots` |
| `src/app/global-not-found.tsx` | есть | — | Next сам ставит `noindex` для 404 |

Чего нет во всём проекте:

- `metadataBase`, `alternates.canonical`, `openGraph` / `twitter`, `opengraph-image`;
- `app/robots.ts` / `robots.txt`, `app/sitemap.ts` / `sitemap.xml` (в `public/` только `mascot/` и `portfolio/`);
- JSON-LD, `verification`;
- переменная с публичным адресом сайта: в `.env.example` только `DATABASE_URL`, `PAYLOAD_SECRET`, `TEST_ADMIN_*`; в `payload.config.ts` нет `serverURL`.

Что есть:

- `src/app/(site)/icon.svg` — фавикон по файловой конвенции;
- `lang="ru"`;
- суффикс « · Кастомные чехлы» в каждом title, но вручную, а не через `title.template`;
- в админке `admin.meta.titleSuffix`.

Все контентные страницы `force-dynamic`. Отдельных URL у товаров витрины и работ портфолио нет (только `?work=` и `?product=`), поэтому sitemap из одних статических маршрутов покрывает все страницы.

## Источники

- Next 16.4.6: `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`, `.../03-file-conventions/01-metadata/{robots,sitemap,opengraph-image}.md`, `.../02-guides/json-ld.md`, `.../05-config/01-next-config-js/basePath.md`, `.../03-file-conventions/not-found.md`, `.../02-guides/streaming.md`; код `node_modules/next/dist/lib/metadata/resolvers/resolve-url.js`, `node_modules/next/dist/shared/lib/router/utils/html-bots.js`.
- Payload 3.94: `node_modules/@payloadcms/next/dist/utilities/meta.js`, `node_modules/payload/dist/config/types.d.ts`.
- Яндекс: robots-txt, clean-param, metatags, sitemap, rights, site-region, data-transmit, questions/conditions, search-appearance/product, search-appearance/services, schema-org/intro, robot-workings/double и canonical (ссылки в тексте); блог Вебмастера про Host и Crawl-delay; блог Платона Щукина о региональности.
- Google: search-gallery, faqpage, block-indexing, build-sitemap.
- schema.org: Organization, LocalBusiness, Product, Offer, VisualArtwork, FAQPage, Service.

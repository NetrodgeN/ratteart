import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { ru } from "@payloadcms/translations/languages/ru";
import path from "path";
import { buildConfig, type CollectionBeforeValidateHook, type CollectionConfig } from "payload";
import sharp from "sharp";
import { fileURLToPath } from "url";
import { FaqTopics } from "./collections/FaqTopics";
import { Media } from "./collections/Media";
import { OrderFiles } from "./collections/OrderFiles";
import { Orders } from "./collections/Orders";
import { Portfolio } from "./collections/Portfolio";
import { Products } from "./collections/Products";
import { Reviews } from "./collections/Reviews";
import { Users } from "./collections/Users";
import { Home } from "./globals/Home";
import { publishPagesFromBeforeDrafts } from "./globals/livePreview";
import { Operator } from "./globals/Operator";
import { PortfolioPage } from "./globals/PortfolioPage";
import { Prices } from "./globals/Prices";
import { Seo } from "./globals/Seo";
import { Telegram } from "./globals/Telegram";
import { telegramEndpoints } from "./lib/telegramEndpoints";
import { telegramTable } from "./lib/telegramSchema";
import { migrations } from "./migrations";

const dirname = path.dirname(fileURLToPath(import.meta.url));

// allowIDOnCreate действует на весь адаптер. У остальных коллекций id выдаёт счётчик БД.
const discardCreateID: CollectionBeforeValidateHook = ({ data, operation }) => {
  if (operation === "create" && data) delete data.id;
  return data;
};

function useDatabaseID(collection: CollectionConfig): CollectionConfig {
  if (collection.slug === Orders.slug) return collection;
  return {
    ...collection,
    hooks: {
      ...collection.hooks,
      beforeValidate: [discardCreateID, ...(collection.hooks?.beforeValidate ?? [])],
    },
  };
}

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: " · Роспись чехла для телефона",
    },
    // Без этого даты в админке выглядят как «октября 16-е 2026, 8:14 ДП»
    dateFormat: "dd.MM.yyyy, HH:mm",
    // По умолчанию аватарка грузится с gravatar.com: туда уходил хеш email, а когда сервис не отвечал, страница
    // админки не догружалась
    avatar: "default",
  },
  // По умолчанию сервер отправляет статистику использования на telemetry.payloadcms.com
  telemetry: false,
  // Админка только на русском — ей пользуется художник
  i18n: {
    supportedLanguages: { ru },
    fallbackLanguage: "ru",
  },
  collections: [Orders, OrderFiles, Portfolio, Products, Reviews, FaqTopics, Media, Users].map(
    useDatabaseID,
  ),
  endpoints: telegramEndpoints,
  globals: [Home, PortfolioPage, Prices, Operator, Seo, Telegram],
  // Страницы, сохранённые до включения черновиков, иначе пропали бы из публичного API
  onInit: publishPagesFromBeforeDrafts,
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    afterSchemaInit: [
      ({ schema }) => {
        schema.tables.telegram_outbox = telegramTable(schema.tables.orders.id);
        return schema;
      },
    ],
    // Локальный dev подгоняет таблицы под конфиг сам; DB_PUSH=false оставляет схему только из миграций.
    // В production push не работает никогда
    push: process.env.DB_PUSH !== "false",
    migrationDir: path.resolve(dirname, "migrations"),
    // В production недостающие миграции применяются при запуске (src/instrumentation.ts)
    prodMigrations: migrations,
    // Заказам номер выбирает хук в Orders.ts; без этой настройки Payload молча берёт id из счётчика
    allowIDOnCreate: true,
    pool: {
      connectionString: process.env.DATABASE_URL || "",
      // База принимает соединения, но молчит: запрос получает ошибку, а не ждёт вечно.
      // statement_timeout не ставим: он оборвал бы долгую миграцию
      connectionTimeoutMillis: 10_000,
    },
  }),
  sharp,
});

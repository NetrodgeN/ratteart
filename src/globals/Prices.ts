import type { Field, GlobalConfig } from "payload";
import { isLoggedIn, publishedOrLoggedIn } from "../access";
import { publishByDefault } from "./publishByDefault";

const levels = [
  { name: "easy", label: "Лёгкий" },
  { name: "medium", label: "Средний" },
  { name: "hard", label: "Сложный" },
] as const;

/** Цена по трём уровням в одну строку */
const priceRow = (name: string, label: string): Field => ({
  name,
  label,
  type: "group",
  fields: [
    {
      type: "row",
      fields: levels.map((level) => ({
        name: level.name,
        label: `${level.label}, ₽`,
        type: "number" as const,
        required: true,
        min: 0,
        admin: { description: "0 — на сайте будет «по договорённости»" },
      })),
    },
  ],
});

/** Страница «Цены»: описание уровней сложности и их цены. Шкала сложности и подписи easy/medium/hard заданы в коде */
export const Prices: GlobalConfig = {
  slug: "prices",
  label: "Цены",
  admin: {
    group: "Страницы",
    // Справа от полей — страница сайта с черновиком; обновляется после каждого автосохранения
    livePreview: { url: "/prices?preview" },
  },
  // Правки копятся в черновике и попадают на сайт только по «Опубликовать»
  versions: { max: 20, drafts: { autosave: true } },
  // Обход бага Payload 3.93: админка ищет опубликованную версию с select { updatedAt } и проверяет
  // её _status, которого в выборке нет. Без этого при черновике статус «Черновик» вместо «Изменено»
  // и нет ссылки «Вернуться к опубликованному» (getVersions в @payloadcms/next)
  forceSelect: { _status: true },
  hooks: { beforeOperation: [publishByDefault] },
  access: {
    read: publishedOrLoggedIn,
    update: isLoggedIn,
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "Уровни сложности",
          fields: levels.map((level): Field => ({
            name: level.name,
            label: level.label,
            type: "group",
            fields: [
              {
                type: "row",
                fields: [
                  { name: "title", label: "Название", type: "text", required: true },
                  { name: "lead", label: "Подзаголовок", type: "text", required: true },
                ],
              },
              {
                name: "points",
                label: "Признаки уровня",
                labels: { singular: "Признак", plural: "Признаки" },
                type: "array",
                fields: [{ name: "text", label: "Текст", type: "text", required: true }],
              },
              {
                name: "photo",
                label: "Пример работы",
                type: "upload",
                relationTo: "media",
                required: true,
              },
            ],
          })),
        },
        {
          label: "Цены по уровням",
          fields: [
            priceRow("sketch", "Разработка эскиза"),
            priceRow("painting", "Роспись чехла"),
            { name: "caseNote", label: "Чехол — текст под работами", type: "text", required: true },
            {
              name: "deliveryNote",
              label: "Доставка — текст под работами",
              type: "text",
              required: true,
            },
          ],
        },
      ],
    },
  ],
};

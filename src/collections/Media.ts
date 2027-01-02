import type { CollectionConfig } from "payload";
import { makeUpright } from "../lib/uprightPhoto";

/** Публичные картинки сайта (фото работ и т.п.). Файлы лежат в /media (на VPS — docker volume). Файлы заказов — в OrderFiles */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Файл", plural: "Медиафайлы" },
  admin: {
    group: "Контент",
  },
  access: {
    // Записи видны всем, а файл — только если он есть в этой коллекции. При простом true Payload отдаёт
    // с диска всё, что лежит в media, а там же каталог orders с файлами заказов (OrderFiles)
    read: ({ isReadingStaticFile }) =>
      isReadingStaticFile ? { filename: { exists: true } } : true,
  },
  hooks: {
    // До того, как Payload измерит файл: в базу попадут размеры уже повёрнутого фото
    beforeOperation: [
      async ({ operation, overrideAccess, req }) => {
        // Payload проверяет права только после этого хука, а распаковка чужого огромного фото съела бы память
        // сервера. Условие повторяет права на запись по умолчанию: появятся свои create и update — обновить и его
        if (!overrideAccess && !req.user) return;
        if ((operation === "create" || operation === "update") && req.file)
          await makeUpright(req.file);
      },
    ],
  },
  fields: [
    {
      name: "alt",
      label: "Описание картинки",
      type: "text",
      required: true,
    },
  ],
  upload: {
    staticDir: "media",
  },
};

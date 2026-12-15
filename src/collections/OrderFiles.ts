import { randomUUID } from "node:crypto";
import type { CollectionConfig } from "payload";
import { isAdmin, isLoggedIn } from "../access";

/**
 * Уникальное имя файла ещё до того, как Payload начнёт подбирать свободное. Свой подбор Payload делает
 * без блокировки: ищет «reference-1» в базе, пишет файл на диск и только потом вставляет запись.
 * Две одновременные заявки получали одно имя — вторая падала на уникальном filename, успев затереть
 * на диске файл первой. Исходное имя остаётся в начале, чтобы файл было видно в админке
 */
const uniqueFilename = (name: string) => {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name;
  const extension = dot > 0 ? name.slice(dot) : "";
  return `${base || "file"}-${randomUUID()}${extension}`;
};

/** Файлы заказов: превью макета и картинки клиента. В отличие от Media, видны только вошедшим в админку */
export const OrderFiles: CollectionConfig = {
  slug: "order-files",
  labels: { singular: "Файл заказа", plural: "Файлы заказов" },
  admin: {
    group: "Заказы",
  },
  access: {
    read: isLoggedIn,
    create: isLoggedIn,
    update: isLoggedIn,
    delete: isAdmin,
  },
  upload: {
    staticDir: "media/orders",
    mimeTypes: ["image/*"],
  },
  hooks: {
    // beforeOperation — до generateFileData, где Payload выбирает имя. И при создании, и при замене файла в админке
    beforeOperation: [
      ({ operation, req }) => {
        if ((operation === "create" || operation === "update") && req.file)
          req.file.name = uniqueFilename(req.file.name);
      },
    ],
  },
  fields: [],
};

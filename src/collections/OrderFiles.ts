import type { CollectionConfig } from "payload";
import { isAdmin, isLoggedIn } from "../access";
import { uniqueFilename } from "../lib/uniqueFilename";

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
    // Уникальное имя ещё до того, как Payload начнёт подбирать свободное. Свой подбор Payload делает
    // без блокировки: ищет «reference-1» в базе, пишет файл на диск и только потом вставляет запись.
    // Две одновременные заявки получали одно имя — вторая падала на уникальном filename, успев затереть
    // на диске файл первой.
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

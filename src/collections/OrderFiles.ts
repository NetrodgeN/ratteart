import type {CollectionConfig} from "payload";
import {isAdmin, isLoggedIn} from "../access";

/** Файлы заказов: превью макета и картинки клиента. В отличие от Media, видны только вошедшим в админку */
export const OrderFiles: CollectionConfig = {
    slug: "order-files",
    labels: {singular: "Файл заказа", plural: "Файлы заказов"},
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
    fields: [],
};

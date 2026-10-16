import type {CollectionConfig} from "payload";

/** Публичные картинки сайта (фото работ и т.п.). Файлы лежат в /media (на VPS — docker volume). Файлы заказов — в OrderFiles */
export const Media: CollectionConfig = {
    slug: "media",
    labels: {singular: "Файл", plural: "Медиафайлы"},
    admin: {
        group: "Контент",
    },
    access: {
        read: () => true,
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

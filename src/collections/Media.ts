import type {CollectionConfig} from "payload";

/** Загруженные картинки: фото работ, превью заказов. Файлы лежат в /media (на VPS — docker volume) */
export const Media: CollectionConfig = {
    slug: "media",
    labels: {singular: "Файл", plural: "Медиафайлы"},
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

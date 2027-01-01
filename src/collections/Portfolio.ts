import type { CollectionConfig } from "payload";
import { isLoggedIn } from "../access";

/** Работы для портфолио. Порядок на сайте — как в списке админки (перетаскиванием) */
export const Portfolio: CollectionConfig = {
  slug: "portfolio",
  labels: { singular: "Работа", plural: "Портфолио" },
  orderable: true,
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "type", "photo"],
    group: "Контент",
    description:
      "Порядок работ на сайте такой же, как здесь: перетащите строку, чтобы поменять. "
      + "Чтобы удалить работы, отметьте их галочками и нажмите «Удалить»: они пропадут и из мозаик, и из отзывов.",
  },
  access: {
    read: () => true,
    create: isLoggedIn,
    update: isLoggedIn,
    // Ссылки на удалённую работу (мозаики, отзывы) база очищает сама; фото остаётся в медиафайлах
    delete: isLoggedIn,
  },
  fields: [
    { name: "title", label: "Название", type: "text", required: true },
    {
      name: "type",
      label: "Категория",
      type: "select",
      required: true,
      defaultValue: "аниме",
      options: [
        { label: "Аниме", value: "аниме" },
        { label: "Игры", value: "игры" },
        { label: "Другое", value: "другое" },
      ],
    },
    { name: "photo", label: "Фото", type: "upload", relationTo: "media", required: true },
    {
      name: "likes",
      label: "Стартовые лайки",
      type: "number",
      defaultValue: 0,
      min: 0,
      admin: {
        // У новой работы лайков нет (defaultValue), поле нужно только для правки готовой
        condition: (_data, _siblingData, { operation }) => operation !== "create",
        description: "Пока нет общего счётчика, сайт показывает это число плюс лайк посетителя",
      },
    },
  ],
};

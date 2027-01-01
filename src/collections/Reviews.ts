import type { CollectionConfig } from "payload";
import { isAdmin, isLoggedIn } from "../access";

/** Отзывы на главной */
export const Reviews: CollectionConfig = {
  slug: "reviews",
  labels: { singular: "Отзыв", plural: "Отзывы" },
  orderable: true,
  admin: {
    useAsTitle: "name",
    defaultColumns: ["name", "score", "published", "text"],
    group: "Контент",
  },
  access: {
    read: () => true,
    create: isLoggedIn,
    update: isLoggedIn,
    delete: isAdmin,
  },
  fields: [
    {
      type: "row",
      fields: [
        { name: "name", label: "Имя клиента", type: "text", required: true },
        {
          name: "score",
          label: "Оценка",
          type: "number",
          required: true,
          min: 1,
          max: 5,
          defaultValue: 5,
          admin: { step: 1, description: "Целое число звёзд от 1 до 5" },
          // Свой validate заменяет встроенный (required, min, max) — проверяем всё здесь
          validate: (value: number | null | undefined) => {
            if (value == null) return "Укажите оценку";
            return Number.isInteger(value) && value >= 1 && value <= 5
              ? true
              : "Оценка — целое число от 1 до 5";
          },
        },
      ],
    },
    { name: "text", label: "Текст отзыва", type: "textarea", required: true },
    {
      name: "work",
      label: "Работа из портфолио",
      type: "relationship",
      relationTo: "portfolio",
      admin: {
        description: "Её фото показывается рядом с отзывом",
        components: { Field: "/components/WorkField/WorkField" },
      },
    },
    {
      /* Стартовые отзывы из сида — заглушки. Выдавать их за настоящие нельзя (PRODUCT.md),
         поэтому на сайт попадают только отмеченные вручную */
      name: "published",
      label: "Показывать на сайте",
      type: "checkbox",
      defaultValue: false,
      admin: { description: "Отмечайте только настоящие отзывы клиентов" },
    },
  ],
};

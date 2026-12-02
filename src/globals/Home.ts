import type { Field, GlobalConfig } from "payload";
import { isLoggedIn } from "../access";

/** Мозаика работ на главной: сетка 7×8, у каждой ячейки своя grid-area. Общая для сайта (Showcase)
    и админки (ShowcaseField), чтобы раскладка совпадала */
export const SHOWCASE_AREAS = [
  "1 / 1 / 5 / 4",
  "1 / 4 / 5 / 6",
  "1 / 6 / 6 / 8",
  "5 / 1 / 9 / 3",
  "5 / 3 / 9 / 6",
  "6 / 6 / 9 / 8",
] as const;

export const SHOWCASE_SIZE = SHOWCASE_AREAS.length;

/** Имена полей ячеек: showcase.slot1 … showcase.slot6 */
export const SHOWCASE_SLOTS = SHOWCASE_AREAS.map((_, index) => `slot${index + 1}`);

/** Главная страница: какие работы стоят в ячейках мозаики «Работы» */
export const Home: GlobalConfig = {
  slug: "home",
  label: "Главная",
  admin: { group: "Контент" },
  access: {
    read: () => true,
    update: isLoggedIn,
  },
  fields: [
    {
      name: "showcase",
      label: "Работы на главной",
      type: "group",
      admin: {
        description:
          "Нажмите на ячейку и выберите работу из портфолио. "
          + "Пустая ячейка на сайте заполнится следующей работой из портфолио.",
        // Мозаика с превью вместо шести отдельных полей
        components: { Field: "/components/ShowcaseField/ShowcaseField" },
      },
      fields: SHOWCASE_SLOTS.map((name, index): Field => ({
        name,
        label: `Ячейка ${index + 1}`,
        type: "relationship",
        relationTo: "portfolio",
      })),
    },
  ],
};

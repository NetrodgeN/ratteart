import type { GlobalConfig } from "payload";
import { isLoggedIn } from "../access";
import { mosaicField } from "../fields/mosaicField";
import { HOME_MOSAIC } from "../lib/mosaic";

/** Главная страница: какие работы стоят в ячейках мозаики «Работы» */
export const Home: GlobalConfig = {
  slug: "home",
  label: "Главная",
  admin: { group: "Страницы" },
  access: {
    read: () => true,
    update: isLoggedIn,
  },
  fields: [mosaicField({ name: "showcase", label: "Работы на главной", layouts: HOME_MOSAIC })],
};

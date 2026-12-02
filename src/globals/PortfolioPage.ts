import type { GlobalConfig } from "payload";
import { isLoggedIn } from "../access";
import { mosaicField } from "../fields/mosaicField";
import { PORTFOLIO_MOSAIC } from "../lib/mosaic";

/** Страница «Портфолио»: страницы мозаики по 12 работ, листаются точками под мозаикой.
    Нет ни одной страницы — сайт раскладывает все работы портфолио по порядку */
export const PortfolioPage: GlobalConfig = {
  slug: "portfolio-page",
  label: "Страница портфолио",
  admin: { group: "Контент" },
  access: {
    read: () => true,
    update: isLoggedIn,
  },
  fields: [
    {
      name: "pages",
      label: "Страницы",
      labels: { singular: "Страница", plural: "Страницы" },
      type: "array",
      admin: {
        description:
          "Каждая страница — мозаика из 12 работ. Порядок страниц меняется перетаскиванием. "
          + "Пока страниц нет, на сайте все работы портфолио по порядку.",
      },
      fields: [mosaicField({ name: "works", label: "Работы", layouts: PORTFOLIO_MOSAIC })],
    },
  ],
};

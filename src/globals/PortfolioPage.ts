import type { GlobalConfig } from "payload";
import { isLoggedIn } from "../access";
import { mosaicField } from "../fields/mosaicField";
import { PORTFOLIO_MOSAIC, mosaicSlots } from "../lib/mosaic";
import { withLivePreview } from "./livePreview";

/** Работ на одной странице мозаики */
const PAGE_SIZE = mosaicSlots(PORTFOLIO_MOSAIC).length;

/** Страница «Портфолио»: страницы мозаики по PAGE_SIZE работ, листаются точками под мозаикой.
    Нет ни одной страницы — сайт раскладывает все работы портфолио по порядку */
export const PortfolioPage: GlobalConfig = withLivePreview("/portfolio", {
  slug: "portfolio-page",
  label: "Портфолио",
  admin: { group: "Страницы" },
  // Чтение задаёт withLivePreview: черновик — только после входа
  access: { update: isLoggedIn },
  fields: [
    {
      name: "pages",
      label: "Страницы",
      labels: { singular: "Страница", plural: "Страницы" },
      type: "array",
      admin: {
        description:
          `Каждая страница — мозаика из ${PAGE_SIZE} работ. Порядок страниц меняется перетаскиванием. `
          + "Пока страниц нет, на сайте все работы портфолио по порядку.",
      },
      fields: [mosaicField({ name: "works", label: "Работы", layouts: PORTFOLIO_MOSAIC })],
    },
  ],
});

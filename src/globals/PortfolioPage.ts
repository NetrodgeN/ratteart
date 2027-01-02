import type { Field, GlobalBeforeOperationHook, GlobalConfig } from "payload";
import { isLoggedIn } from "../access";
import { MOSAIC_HINT, mosaicField } from "../fields/mosaicField";
import { PORTFOLIO_MOSAIC, mosaicSlots } from "../lib/mosaic";
import { DEFAULT_LAYOUT, MAX_BLOCKS, upgradePage } from "../lib/mosaicBlocks";
import { withLivePreview } from "./livePreview";

/** До операции: потом Payload подставит в blocks значение по умолчанию, и старую страницу не узнать */
const upgradePages: GlobalBeforeOperationHook = ({ args, operation }) => {
  if (operation !== "update" || !Array.isArray(args.data?.pages)) return args;
  return { ...args, data: { ...args.data, pages: args.data.pages.map(upgradePage) } };
};

/** Ячейки прошлой версии. Сайт их не читает: они нужны предыдущему образу при откате.
    Удалить следующим релизом вместе с upgradePage, PORTFOLIO_MOSAIC и mosaicSlots */
const legacyWorks: Field = {
  name: "works",
  type: "group",
  admin: { hidden: true },
  fields: mosaicSlots(PORTFOLIO_MOSAIC).map((name): Field => ({
    name,
    type: "relationship",
    relationTo: "portfolio",
  })),
};

/** Страница «Портфолио»: лента блоков мозаики. Блоки собраны в части (поле pages: раньше это были
    страницы), сайт показывает все части подряд. Нет ни одной — сайт раскладывает все работы по порядку */
export const PortfolioPage: GlobalConfig = withLivePreview("/portfolio", {
  slug: "portfolio-page",
  label: "Портфолио",
  admin: { group: "Страницы" },
  // Чтение задаёт withLivePreview: черновик — только после входа
  access: { update: isLoggedIn },
  hooks: { beforeOperation: [upgradePages] },
  fields: [
    {
      name: "pages",
      label: "Части ленты",
      labels: { singular: "Часть ленты", plural: "Части ленты" },
      type: "array",
      admin: {
        description:
          "На сайте все части идут подряд одной лентой. Часть собирается из блоков с разными раскладками. "
          + "Порядок частей и блоков меняется перетаскиванием. "
          + "Работа, которая уже стоит в ленте, второй раз не выбирается. "
          + "Пока частей нет, на сайте все работы портфолио по порядку.",
      },
      fields: [
        {
          name: "blocks",
          label: "Блоки",
          labels: { singular: "Блок", plural: "Блоки" },
          type: "array",
          // Имя таблицы: с полным путём имена связей не помещаются в 63 символа PostgreSQL
          dbName: "portfolio_page_blocks",
          required: true,
          minRows: 1,
          maxRows: MAX_BLOCKS,
          admin: { description: MOSAIC_HINT },
          defaultValue: [{ tiles: { layout: DEFAULT_LAYOUT } }],
          fields: [mosaicField({ name: "tiles", label: false, choice: true })],
        },
        legacyWorks,
      ],
    },
  ],
});

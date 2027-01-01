import type { Field, GroupField } from "payload";
import { BLOCK_LAYOUT_IDS, BLOCK_LAYOUTS, DEFAULT_LAYOUT, MAX_TILES } from "../lib/mosaicBlocks";

export const MOSAIC_HINT =
  "Нажмите на ячейку и выберите работу из портфолио. Чтобы поменять работы местами, перетащите одну на другую. "
  + "Кнопка «Кадр» (рамка в углу ячейки) двигает и увеличивает фото. Пустая ячейка на сайте останется пустой.";

/** Поле-мозаика: один блок из ячеек slot1…slotN (связи с портфолио) с кадрами crop1…cropN (src/lib/crop.ts).
    В админке — та же сетка с превью, что на сайте (src/components/MosaicField).
    choice — блок страницы портфолио: можно выбрать и отразить раскладку, а работы не повторяются.
    Без choice — всегда «Мозаика» */
export const mosaicField = ({
  name,
  label,
  choice = false,
}: {
  name: string;
  label: string | false;
  choice?: boolean;
}): GroupField => ({
  name,
  label,
  type: "group",
  admin: {
    // У блоков страницы подсказка одна на список (src/globals/PortfolioPage.ts)
    description: choice ? undefined : MOSAIC_HINT,
    components: {
      Field: {
        path: "/components/MosaicField/MosaicField",
        clientProps: { choice },
      },
    },
  },
  fields: [
    ...(choice ? layoutFields : []),
    ...Array.from({ length: MAX_TILES }, (_, index): Field[] => [
      {
        name: `slot${index + 1}`,
        label: `Ячейка ${index + 1}`,
        type: "relationship",
        relationTo: "portfolio",
      },
      { name: `crop${index + 1}`, label: `Кадр ${index + 1}`, type: "json" },
    ]).flat(),
  ],
});

const layoutFields: Field[] = [
  {
    name: "layout",
    label: "Раскладка",
    type: "select",
    required: true,
    defaultValue: DEFAULT_LAYOUT,
    options: BLOCK_LAYOUT_IDS.map((value) => ({ value, label: BLOCK_LAYOUTS[value].label })),
  },
  { name: "mirrored", label: "Отразить зеркально", type: "checkbox", defaultValue: false },
];

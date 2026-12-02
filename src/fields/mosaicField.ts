import type { Field, GroupField } from "payload";
import { type MosaicLayout, mosaicSlots } from "../lib/mosaic";

/** Поле-мозаика для глобалов: группа ячеек slot1…slotN (связи с портфолио), в админке — та же
    мозаика с превью, что на сайте (src/components/MosaicField) */
export const mosaicField = ({
  name,
  label,
  layouts,
}: {
  name: string;
  label: string;
  layouts: MosaicLayout[];
}): GroupField => ({
  name,
  label,
  type: "group",
  admin: {
    description:
      "Нажмите на ячейку и выберите работу из портфолио. Пустая ячейка на сайте останется пустой.",
    components: {
      Field: {
        path: "/components/MosaicField/MosaicField",
        clientProps: { layouts },
      },
    },
  },
  fields: mosaicSlots(layouts).map((slot, index): Field => ({
    name: slot,
    label: `Ячейка ${index + 1}`,
    type: "relationship",
    relationTo: "portfolio",
  })),
});

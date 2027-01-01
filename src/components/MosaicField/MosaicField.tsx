"use client";

import {
  ConfirmationModal,
  Drawer,
  FieldDescription,
  FieldLabel,
  useForm,
  useFormFields,
  useModal,
} from "@payloadcms/ui";
import type { GroupFieldClientProps } from "payload";
import { useMemo, useState } from "react";
import CropEditor from "@/components/CropEditor/CropEditor";
import LayoutPicker from "@/components/LayoutPicker/LayoutPicker";
import WorkPicker from "@/components/WorkPicker/WorkPicker";
import { type Crop, parseCrop } from "@/lib/crop";
import {
  blockGrid,
  type BlockLayout,
  MAX_TILES,
  refitSlots,
  type SlotValue,
  toLayout,
  usedWorks,
} from "@/lib/mosaicBlocks";
import { useWorks } from "@/lib/useWorks";
import MosaicSlot from "./MosaicSlot";
import "./MosaicField.css";

type BlockState = { layout: BlockLayout; mirrored: boolean; slots: SlotValue[]; crops: Crop[] };

/** Поле-мозаика (mosaicField): блок с той же сеткой, что на сайте; в каждую ячейку выбирается работа
    и её кадр. choice (из clientProps) — блок страницы портфолио: с выбором раскладки и без повторов */
export default function MosaicField({
  field,
  path,
  choice,
}: GroupFieldClientProps & { choice: boolean }) {
  const { works, failed } = useWorks();
  const { dispatchFields, setModified, getDataByPath } = useForm();
  const { openModal, closeModal } = useModal();
  const { layout, mirrored, slots, crops } = useBlockState(path);
  const used = useUsedWorks();
  /** Ячейка, для которой открыт выбор работы или кадр */
  const [active, setActive] = useState(0);
  /** Раскладка, которая ждёт подтверждения: в ней не хватит места всем работам */
  const [pending, setPending] = useState<BlockLayout | null>(null);

  const grid = blockGrid(layout, mirrored);
  // Путь уникален и между страницами портфолио (pages.0.blocks.0.tiles), номер ячейки — нет
  const slug = path.replace(/\W/g, "-");
  const pickSlug = `mosaic-pick-${slug}`;
  const cropSlug = `mosaic-crop-${slug}`;
  const confirmSlug = `mosaic-layout-${slug}`;
  const workOf = (id: SlotValue | undefined) => works?.find((work) => work.id === id);
  const activeWork = workOf(slots[active]);

  const update = (values: Record<string, unknown>) => {
    for (const [fieldPath, value] of Object.entries(values))
      dispatchFields({ type: "UPDATE", path: fieldPath, value });
    setModified(true);
  };
  const slotPath = (index: number) => `${path}.slot${index + 1}`;
  const cropPath = (index: number) => `${path}.crop${index + 1}`;
  const open = (index: number, modal: string) => {
    setActive(index);
    openModal(modal);
  };

  const changeLayout = (next: BlockLayout) => {
    const refit = refitSlots(slots, next).slots;
    update({
      [`${path}.layout`]: next,
      // У ячеек новой раскладки другая форма: прежние кадры к ним не подходят
      ...Object.fromEntries(
        refit.flatMap((work, index) => [
          [slotPath(index), work],
          [cropPath(index), null],
        ]),
      ),
    });
  };
  const dropped = pending ? refitSlots(slots, pending).dropped.length : 0;

  return (
    <div className="field-type mosaic-field">
      {field.label && <FieldLabel label={field.label} />}
      <FieldDescription
        description={field.admin?.description}
        path={path}
      />
      {choice && (
        <LayoutPicker
          layout={layout}
          mirrored={mirrored}
          onLayout={(next) => {
            if (refitSlots(slots, next).dropped.length === 0) return changeLayout(next);
            setPending(next);
            openModal(confirmSlug);
          }}
          onMirror={(next) => update({ [`${path}.mirrored`]: next })}
        />
      )}
      <div
        className="mosaic-field-grid"
        style={grid.style}>
        {grid.tiles.map(({ area, ratio }, index) => {
          const id = slots[index];
          return (
            <MosaicSlot
              key={index}
              number={index + 1}
              style={{ gridArea: area, aspectRatio: grid.fixedRows ? undefined : ratio }}
              work={workOf(id)}
              crop={crops[index]}
              loading={Boolean(id) && !works && !failed}
              repeated={choice && id !== null && (used[id]?.length ?? 0) > 1}
              // Местами меняются работы одной страницы портфолио (или мозаики главной)
              scope={path.replace(/\.blocks\..*$/, "")}
              path={slotPath(index)}
              onPick={() => open(index, pickSlug)}
              onCrop={() => open(index, cropSlug)}
              onClear={() => update({ [slotPath(index)]: null, [cropPath(index)]: null })}
              onSwap={(from) =>
                update({
                  [slotPath(index)]: getDataByPath(from),
                  [cropPath(index)]: null,
                  [from]: id,
                  [from.replace(/slot(\d+)$/, "crop$1")]: null,
                })
              }
            />
          );
        })}
      </div>

      <WorkPicker
        slug={pickSlug}
        title={`Ячейка ${active + 1}`}
        works={works}
        failed={failed}
        value={slots[active]}
        taken={choice ? takenLabels(used) : undefined}
        onPick={(id) => {
          // Та же работа — кадр остаётся
          if (id !== slots[active]) update({ [slotPath(active)]: id, [cropPath(active)]: null });
          closeModal(pickSlug);
        }}
      />
      <Drawer
        slug={cropSlug}
        title={`Кадр, ячейка ${active + 1}`}>
        {activeWork && grid.tiles[active] && (
          <CropEditor
            key={`${active}-${activeWork.id}`}
            work={activeWork}
            ratio={grid.tiles[active].ratio}
            value={crops[active]}
            onDone={(crop) => {
              update({ [cropPath(active)]: crop });
              closeModal(cropSlug);
            }}
          />
        )}
      </Drawer>
      {choice && (
        <ConfirmationModal
          modalSlug={confirmSlug}
          heading="Сменить раскладку?"
          body={`В новой раскладке меньше ячеек. Не поместятся и будут убраны из блока работы: ${dropped}.`}
          confirmLabel="Сменить"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            if (pending) changeLayout(pending);
            setPending(null);
          }}
        />
      )}
    </div>
  );
}

const takenLabels = (used: Record<number, number[]>) =>
  Object.fromEntries(
    Object.entries(used).map(([id, pages]) => [id, `Уже на странице ${pages[0]}`]),
  );

/** Значения блока из формы. Селектор отдаёт строку: новый объект перерисовывал бы поле
    при каждом изменении любого поля формы */
function useBlockState(path: string): BlockState {
  const json = useFormFields(([fields]) =>
    JSON.stringify({
      layout: fields[`${path}.layout`]?.value,
      mirrored: fields[`${path}.mirrored`]?.value,
      slots: Array.from({ length: MAX_TILES }, (_, i) => fields[`${path}.slot${i + 1}`]?.value),
      crops: Array.from({ length: MAX_TILES }, (_, i) => fields[`${path}.crop${i + 1}`]?.value),
    }),
  );
  return useMemo(() => {
    const state = JSON.parse(json) as Record<"layout" | "mirrored", unknown>
      & Record<"slots" | "crops", unknown[]>;
    return {
      layout: toLayout(state.layout),
      mirrored: state.mirrored === true,
      slots: state.slots.map((id) => (typeof id === "number" ? id : null)),
      crops: state.crops.map(parseCrop),
    };
  }, [json]);
}

/** Работы, которые уже стоят на страницах портфолио (usedWorks) */
function useUsedWorks() {
  const json = useFormFields(([fields]) => JSON.stringify(usedWorks(fields)));
  return useMemo(() => JSON.parse(json) as Record<number, number[]>, [json]);
}

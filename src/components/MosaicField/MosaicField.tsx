"use client";

import { FieldDescription, FieldLabel, useField, useModal } from "@payloadcms/ui";
import Image from "next/image";
import type { GroupFieldClientProps } from "payload";
import WorkPicker from "@/components/WorkPicker/WorkPicker";
import { asset } from "@/lib/asset";
import { MOSAIC_BLOCK_SIZE, MOSAIC_LAYOUTS, type MosaicLayout } from "@/lib/mosaic";
import { type Work, useWorks } from "@/lib/useWorks";
import "./MosaicField.css";

/** Поле-мозаика (mosaicField): те же блоки, что на сайте; в каждую ячейку выбирается работа.
    layouts приходит из clientProps поля */
export default function MosaicField({
  field,
  path,
  layouts,
}: GroupFieldClientProps & { layouts: MosaicLayout[] }) {
  const { works, failed } = useWorks();
  return (
    <div className="field-type mosaic-field">
      <FieldLabel label={field.label} />
      <FieldDescription
        description={field.admin?.description}
        path={path}
      />
      {layouts.map((layout, block) => (
        <div
          key={block}
          className="mosaic-field-grid">
          {MOSAIC_LAYOUTS[layout].map((area, cell) => {
            const number = block * MOSAIC_BLOCK_SIZE + cell + 1;
            return (
              <Slot
                key={number}
                path={`${path}.slot${number}`}
                number={number}
                area={area}
                works={works}
                failed={failed}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Ячейка мозаики: превью выбранной работы, клик открывает выбор из портфолио */
function Slot({
  path,
  number,
  area,
  works,
  failed,
}: {
  path: string;
  number: number;
  area: string;
  works: Work[] | null;
  failed: boolean;
}) {
  const { value, setValue } = useField<number | null>({ path });
  const { openModal, closeModal } = useModal();
  // Путь уникален и между страницами портфолио (pages.0.works.slot1), номер ячейки — нет
  const drawerSlug = `mosaic-pick-${path.replace(/\W/g, "-")}`;
  const work = works?.find((item) => item.id === value);

  const pick = (id: number) => {
    setValue(id);
    closeModal(drawerSlug);
  };

  return (
    <div
      className="mosaic-field-slot"
      style={{ gridArea: area }}>
      <button
        type="button"
        className="mosaic-field-cell"
        aria-label={
          work ? `Ячейка ${number}: ${work.title}. Заменить` : `Ячейка ${number}: выбрать работу`
        }
        onClick={() => openModal(drawerSlug)}>
        {work?.src ? (
          <Image
            src={asset(work.src)}
            alt=""
            fill
            sizes="400px"
          />
        ) : (
          <span className="mosaic-field-empty">
            {work ? "Без фото" : value && !works && !failed ? "…" : "+ Выбрать работу"}
          </span>
        )}
        <span className="mosaic-field-number">{number}</span>
        {work && <span className="mosaic-field-title">{work.title}</span>}
      </button>
      {work && (
        <button
          type="button"
          className="mosaic-field-clear"
          aria-label={`Очистить ячейку ${number}`}
          onClick={() => setValue(null)}>
          ×
        </button>
      )}
      <WorkPicker
        slug={drawerSlug}
        title={`Ячейка ${number}`}
        works={works}
        failed={failed}
        value={value}
        onPick={pick}
      />
    </div>
  );
}

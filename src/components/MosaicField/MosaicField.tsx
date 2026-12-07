"use client";

import {
  Drawer,
  FieldDescription,
  FieldLabel,
  useConfig,
  useField,
  useModal,
} from "@payloadcms/ui";
import Image from "next/image";
import type { GroupFieldClientProps } from "payload";
import { useEffect, useState } from "react";
import { asset } from "@/lib/asset";
import { MOSAIC_BLOCK_SIZE, MOSAIC_LAYOUTS, type MosaicLayout } from "@/lib/mosaic";
import type { Media, Portfolio } from "@/payload-types";
import "./MosaicField.css";

/** Работа портфолио в виде, нужном мозаике админки */
type Work = { id: number; title: string; src: string };

const toWork = (doc: Portfolio): Work => ({
  id: doc.id,
  title: doc.title,
  // Фото могли удалить из медиафайлов — тогда photo: null
  src: doc.photo && typeof doc.photo === "object" ? ((doc.photo as Media).url ?? "") : "",
});

/** Работы портфолио из REST API админки, в порядке из админки. works: null — ещё грузятся;
    failed — запрос не удался (например, истекла сессия), это не то же, что пустое портфолио */
function useWorks() {
  const { config } = useConfig();
  const [works, setWorks] = useState<Work[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(asset(`${config.routes.api}/portfolio?depth=1&limit=500&sort=_order`), {
      credentials: "include",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ docs: Portfolio[] }>;
      })
      .then(({ docs }) => setWorks(docs.map(toWork)))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [config.routes.api]);
  return { works, failed };
}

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

  const pick = (id: number | null) => {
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
      <Drawer
        slug={drawerSlug}
        title={`Ячейка ${number}`}>
        {failed ? (
          <p>Не удалось загрузить работы. Обновите страницу или войдите в админку заново.</p>
        ) : works === null ? (
          <p>Загружаю работы…</p>
        ) : works.length === 0 ? (
          <p>В портфолио пока нет работ.</p>
        ) : (
          <div className="mosaic-field-picker">
            {works.map((item) => (
              <button
                type="button"
                key={item.id}
                className={
                  item.id === value
                    ? "mosaic-field-option mosaic-field-option--current"
                    : "mosaic-field-option"
                }
                aria-pressed={item.id === value}
                onClick={() => pick(item.id)}>
                <span className="mosaic-field-thumb">
                  {item.src && (
                    <Image
                      src={asset(item.src)}
                      alt=""
                      fill
                      sizes="200px"
                    />
                  )}
                </span>
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
}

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
import type { GroupFieldClientComponent } from "payload";
import { useEffect, useState } from "react";
import { SHOWCASE_AREAS, SHOWCASE_SLOTS } from "@/globals/Home";
import { asset } from "@/lib/asset";
import type { Media, Portfolio } from "@/payload-types";
import "./ShowcaseField.css";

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

/** Поле «Работы на главной»: та же мозаика, что на сайте; в каждую ячейку выбирается работа */
const ShowcaseField: GroupFieldClientComponent = ({ field, path }) => {
  const { works, failed } = useWorks();
  return (
    <div className="field-type showcase-field">
      <FieldLabel label={field.label} />
      <FieldDescription
        description={field.admin?.description}
        path={path}
      />
      <div className="showcase-field-grid">
        {SHOWCASE_SLOTS.map((slot, index) => (
          <Slot
            key={slot}
            path={`${path}.${slot}`}
            number={index + 1}
            area={SHOWCASE_AREAS[index]}
            works={works}
            failed={failed}
          />
        ))}
      </div>
    </div>
  );
};

export default ShowcaseField;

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
  const drawerSlug = `showcase-pick-${number}`;
  const work = works?.find((item) => item.id === value);

  const pick = (id: number | null) => {
    setValue(id);
    closeModal(drawerSlug);
  };

  return (
    <div
      className="showcase-field-slot"
      style={{ gridArea: area }}>
      <button
        type="button"
        className="showcase-field-cell"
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
          <span className="showcase-field-empty">
            {work ? "Без фото" : value && !works && !failed ? "…" : "+ Выбрать работу"}
          </span>
        )}
        <span className="showcase-field-number">{number}</span>
        {work && <span className="showcase-field-title">{work.title}</span>}
      </button>
      {work && (
        <button
          type="button"
          className="showcase-field-clear"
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
          <div className="showcase-field-picker">
            {works.map((item) => (
              <button
                type="button"
                key={item.id}
                className={
                  item.id === value
                    ? "showcase-field-option showcase-field-option--current"
                    : "showcase-field-option"
                }
                aria-pressed={item.id === value}
                onClick={() => pick(item.id)}>
                <span className="showcase-field-thumb">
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

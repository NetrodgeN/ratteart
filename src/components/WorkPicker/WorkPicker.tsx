"use client";

import { Drawer } from "@payloadcms/ui";
import Image from "next/image";
import { asset } from "@/lib/asset";
import type { Work } from "@/lib/useWorks";
import "./WorkPicker.css";

/** Выезжающая панель админки с работами портфолио: фото и название. Открывает её useModal по slug.
    works и failed — из useWorks. Общая для мозаик (MosaicField) и отзывов (WorkField) */
export default function WorkPicker({
  slug,
  title,
  works,
  failed,
  value,
  onPick,
}: {
  slug: string;
  title: string;
  works: Work[] | null;
  failed: boolean;
  value: number | null | undefined;
  onPick: (id: number) => void;
}) {
  return (
    <Drawer
      slug={slug}
      title={title}>
      {failed ? (
        <p>Не удалось загрузить работы. Обновите страницу или войдите в админку заново.</p>
      ) : works === null ? (
        <p>Загружаю работы…</p>
      ) : works.length === 0 ? (
        <p>В портфолио пока нет работ.</p>
      ) : (
        <div className="work-picker">
          {works.map((item) => (
            <button
              type="button"
              key={item.id}
              className={
                item.id === value
                  ? "work-picker-option work-picker-option--current"
                  : "work-picker-option"
              }
              aria-pressed={item.id === value}
              onClick={() => onPick(item.id)}>
              <span className="work-picker-thumb">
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
  );
}

"use client";

import { FieldDescription, FieldError, FieldLabel, useField, useModal } from "@payloadcms/ui";
import Image from "next/image";
import type { RelationshipFieldClientProps } from "payload";
import WorkPicker from "@/components/WorkPicker/WorkPicker";
import { asset } from "@/lib/asset";
import { useWorks } from "@/lib/useWorks";
import "./WorkField.css";

/** Связь с одной работой портфолио: вместо списка заголовков — фото и название,
    клик открывает выбор с фото (WorkPicker) */
export default function WorkField({ field, path, readOnly }: RelationshipFieldClientProps) {
  const { value, setValue, showError, disabled } = useField<number | null>({ path });
  const { works, failed } = useWorks();
  const { openModal, closeModal } = useModal();
  const drawerSlug = `work-pick-${path.replace(/\W/g, "-")}`;
  const work = works?.find((item) => item.id === value);
  const locked = Boolean(readOnly || disabled);

  const label = work
    ? work.title
    : !value
      ? "Выбрать работу"
      : works || failed
        ? "Не удалось показать выбранную работу"
        : "Загружаю…";

  return (
    <div className="field-type work-field">
      <FieldLabel
        label={field.label}
        required={field.required}
      />
      <div className="work-field-row">
        <FieldError
          path={path}
          showError={showError}
        />
        <button
          type="button"
          className="work-field-current"
          aria-label={work ? `${work.title}. Заменить работу` : label}
          disabled={locked}
          onClick={() => openModal(drawerSlug)}>
          <span className="work-field-thumb">
            {work?.src ? (
              <Image
                src={asset(work.src)}
                alt=""
                fill
                sizes="80px"
              />
            ) : (
              <span aria-hidden="true">{value ? "" : "+"}</span>
            )}
          </span>
          <span className="work-field-title">{label}</span>
        </button>
        {Boolean(value) && !locked && (
          <button
            type="button"
            className="work-field-clear"
            onClick={() => setValue(null)}>
            Убрать
          </button>
        )}
      </div>
      <FieldDescription
        description={field.admin?.description}
        path={path}
      />
      <WorkPicker
        slug={drawerSlug}
        title="Работа из портфолио"
        works={works}
        failed={failed}
        value={value}
        onPick={(id) => {
          setValue(id);
          closeModal(drawerSlug);
        }}
      />
    </div>
  );
}

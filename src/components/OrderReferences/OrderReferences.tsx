"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import { ACCEPTED_TYPES, defaultDesign, layerFromFile } from "@/lib/caseDesign";
import { constructorDraftStore } from "@/lib/constructorDraftStore";
import {
  MAX_REFERENCES,
  REFERENCES_LIMIT_HINT,
  type ReferenceError,
  referencesStore,
} from "@/lib/referencesStore";
import { useBrowserStore } from "@/lib/useBrowserStore";
import "./OrderReferences.css";

/** Референсы к заказу своего дизайна: до отправки заявки лежат только в браузере (src/lib/referencesStore.ts).
    constructorHint — показать подпись «примерить в конструкторе» (пока в заказе нет макета) */
export default function OrderReferences({
  constructorHint = false,
}: {
  constructorHint?: boolean;
}) {
  const router = useRouter();
  const { items, persisted } = useBrowserStore(referencesStore);
  const [errors, setErrors] = useState<ReferenceError[]>([]);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const full = items.length >= MAX_REFERENCES;
  // Одно сообщение на месте под полкой: ошибка важнее предупреждения о хранилище, оно — подсказки о лимите
  const storageWarning = !persisted && items.length > 0;

  const addFiles = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    try {
      setErrors(await referencesStore.add(files));
    } finally {
      setBusy(false);
    }
  };

  /** Первый референс — на холст вместо прежних картинок; размер чехла и вырез остаются от рабочего макета */
  const tryInConstructor = async () => {
    const first = items[0];
    setBusy(true);
    try {
      const base = (await constructorDraftStore.read()) ?? defaultDesign();
      const layer = await layerFromFile(
        new File([first.blob], first.name, { type: first.blob.type }),
        base.phone,
      );
      constructorDraftStore.set({ ...base, layers: [layer] });
      router.push("/constructor");
    } catch {
      setErrors([{ reason: "Не удалось подготовить картинку для конструктора" }]);
      setBusy(false);
    }
  };

  return (
    <div className="order-references">
      <b>
        Референсы <span className="order-references-optional">- необязательно</span>
      </b>
      <span className="order-references-note">
        Арты, скриншоты, фото — всё, на что мне ориентироваться: до {MAX_REFERENCES} шт., JPG, PNG
        или WEBP
      </span>
      {constructorHint && (
        <p className="order-references-note">
          Хочешь увидеть, как это будет на чехле? Можно{" "}
          {items.length > 0 ? (
            <button
              type="button"
              className="plain-link"
              disabled={busy}
              onClick={() => void tryInConstructor()}>
              примерить в конструкторе
            </button>
          ) : (
            <Link
              href="/constructor"
              className="plain-link">
              примерить в конструкторе
            </Link>
          )}
        </p>
      )}
      {/* Полка на MAX_REFERENCES рамок: пустые видны пунктиром, картинка занимает готовое место — ничего не сдвигается */}
      <div className="order-references-shelf">
        <div className="order-references-frames ym-hide-content">
          <div
            className="order-references-slots"
            aria-hidden="true">
            {Array.from({ length: MAX_REFERENCES }, (_, index) => (
              <span key={index} />
            ))}
          </div>
          {items.length > 0 && (
            <ul className="order-references-list">
              {items.map((reference) => (
                <li key={reference.id}>
                  <Image
                    src={reference.url}
                    alt={reference.name}
                    width={82}
                    height={82}
                  />
                  <button
                    type="button"
                    className="order-references-remove"
                    onClick={() => void referencesStore.remove(reference.id)}
                    aria-label={`Убрать ${reference.name}`}>
                    <Icon name="close" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Button
          color="line"
          size="sm"
          iconStart={<Icon name="upload" />}
          disabled={full || busy}
          onClick={() => fileRef.current?.click()}>
          {busy ? "Готовим…" : "Приложить картинку"}
        </Button>
      </div>
      <input
        ref={fileRef}
        type="file"
        className="ym-hide-content ym-disable-keys"
        accept={ACCEPTED_TYPES.join(",")}
        multiple
        hidden
        aria-label="Референсы"
        onChange={(event) => {
          void addFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      <div className="order-references-status ym-hide-content">
        {errors.length > 0 ? (
          // Одной строкой: первая ошибка, имя файла обрезается, причина видна целиком; про остальные — счётчик
          <p
            className="order-references-error"
            role="alert">
            {errors[0].file && (
              <>
                <span className="order-references-file">{errors[0].file}</span>:{" "}
              </>
            )}
            <span>{errors[0].reason}</span>
            {errors.length > 1 && <span> · ещё {errors.length - 1}</span>}
          </p>
        ) : storageWarning ? (
          // Браузер не даёт сохранить: с заявкой картинки уйдут, но перезагрузку не переживут
          <p role="status">Картинки пропадут при перезагрузке</p>
        ) : (
          full && <p>{REFERENCES_LIMIT_HINT}</p>
        )}
      </div>
    </div>
  );
}

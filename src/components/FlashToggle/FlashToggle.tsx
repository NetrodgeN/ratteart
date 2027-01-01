"use client";

import HintToggle from "@/components/HintToggle/HintToggle";
import "./FlashToggle.css";

const LOCKED_HINT = "Сначала открепи вырез";
const popupHints = {
  on: "Убрать вырез под вспышку",
  off: "Добавить вырез, если вспышка отдельно от камеры",
};
const sheetHints = {
  on: "Перетащи её на чехле, куда нужно",
  off: "Если вспышка у телефона отдельно от камеры",
};

/** Переключатель выреза под вспышку: есть или нет. disabled — вырезы закреплены булавкой */
export default function FlashToggle({
  on,
  disabled = false,
  inSheet = false,
  onChange,
}: {
  on: boolean;
  disabled?: boolean;
  /** Шторка на телефоне: текст стоит рядом с кнопкой и поясняет состояние.
      Без него — всплывающая подсказка: что сделает нажатие */
  inSheet?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="flash-toggle">
      <HintToggle
        icon="flash"
        label="Вспышка"
        hint={disabled ? LOCKED_HINT : (inSheet ? sheetHints : popupHints)[on ? "on" : "off"]}
        pressed={on}
        disabled={disabled}
        onChange={onChange}
      />
    </div>
  );
}

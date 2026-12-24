"use client";

import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import "./FlashToggle.css";

/** Переключатель выреза под вспышку: есть или нет. disabled — вырезы закреплены булавкой */
export default function FlashToggle({
  on,
  disabled = false,
  onChange,
}: {
  on: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <div className="flash-toggle">
      <Button
        color={on ? "ink" : "line"}
        size="sm"
        iconStart={<Icon name="flash" />}
        aria-pressed={on}
        disabled={disabled}
        onClick={() => onChange(!on)}>
        Вспышка
      </Button>
      <span className="flash-toggle-hint">
        {on ? "Перетащи её на чехле, куда нужно" : "Если вспышка у телефона отдельно от камеры"}
      </span>
    </div>
  );
}

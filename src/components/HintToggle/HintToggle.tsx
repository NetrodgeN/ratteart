import { useId } from "react";
import Button from "@/components/Button/Button";
import Icon, { type IconName } from "@/components/Icon/Icon";
import "./HintToggle.css";

/** Кнопка-переключатель с подсказкой: на компьютере подсказка всплывает при наведении и фокусе,
    на телефоне стоит рядом. Размер кнопки не зависит от состояния и подписи, иконка при включении поворачивается */
export default function HintToggle({
  icon,
  label,
  hint,
  pressed,
  disabled = false,
  onChange,
}: {
  icon: IconName;
  label: string;
  hint: string;
  pressed: boolean;
  disabled?: boolean;
  onChange: (pressed: boolean) => void;
}) {
  const hintId = useId();
  return (
    <div className="hint-toggle">
      <Button
        className="hint-toggle-button"
        color={pressed ? "ink" : "line"}
        size="sm"
        iconStart={<Icon name={icon} />}
        aria-pressed={pressed}
        aria-describedby={hintId}
        disabled={disabled}
        onClick={() => onChange(!pressed)}>
        {label}
      </Button>
      <span
        id={hintId}
        role="tooltip"
        className="hint-toggle-hint">
        {hint}
      </span>
    </div>
  );
}

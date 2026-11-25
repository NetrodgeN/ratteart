"use client";

import { cameraShapes, type CameraShape } from "@/lib/caseDesign";
import "./CameraShapePicker.css";

/** Выбор формы выреза под камеру: кнопки-схемы телефона */
export default function CameraShapePicker({
  value,
  onChange,
  disabled = false,
}: {
  value: CameraShape;
  onChange: (shape: CameraShape) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className="camera-shapes"
      role="radiogroup"
      aria-label="Форма выреза">
      {cameraShapes.map(({ shape, label }) => (
        <button
          key={shape}
          type="button"
          role="radio"
          aria-checked={value === shape}
          className={value === shape ? "camera-shape is-active" : "camera-shape"}
          title={label}
          aria-label={label}
          disabled={disabled}
          onClick={() => onChange(shape)}>
          <CameraShapeIcon shape={shape} />
        </button>
      ))}
    </div>
  );
}

/** Мини-схема телефона с вырезом нужной формы */
function CameraShapeIcon({ shape }: { shape: CameraShape }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true">
      <rect
        x="4"
        y="2"
        width="16"
        height="20"
        rx="4"
      />
      {shape === "plateau" && (
        <rect
          x="5.5"
          y="3.5"
          width="13"
          height="6.5"
          rx="2"
          fill="currentColor"
        />
      )}
      {shape === "square" && (
        <rect
          x="6.5"
          y="4.5"
          width="7"
          height="7"
          rx="2"
          fill="currentColor"
        />
      )}
      {shape === "pill" && (
        <rect
          x="6.5"
          y="4.5"
          width="3.5"
          height="9"
          rx="1.75"
          fill="currentColor"
        />
      )}
      {shape === "bar" && (
        <rect
          x="6"
          y="6"
          width="12"
          height="3.5"
          rx="1.75"
          fill="currentColor"
        />
      )}
      {shape === "circle" && (
        <circle
          cx="12"
          cy="8"
          r="3.5"
          fill="currentColor"
        />
      )}
    </svg>
  );
}

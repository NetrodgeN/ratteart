"use client";

import type { Guides } from "@/lib/canvasGeometry";
import type { Camera, Flash, Layer, PhoneSize } from "@/lib/caseDesign";
import { NO_EXPORT } from "@/lib/exportCasePng";
import CameraRect, { CAMERA_RIM } from "@/components/CaseArt/CameraRect";
import FlashCircle from "@/components/CaseArt/FlashCircle";
import { FLASH_HIT_PX, HANDLE_PX, ROTATE_OFFSET_PX } from "./editorMetrics";
import { layerTransform } from "@/components/CaseArt/LayerImage";
import type { CanvasDragStart } from "./useCanvasGestures";

type EditorOverlayProps = {
  phone: PhoneSize;
  camera: Camera;
  flash: Flash | undefined;
  layers: Layer[];
  selected: Layer | undefined;
  cameraSelected: boolean;
  flashSelected: boolean;
  /** Булавка: вырезы под камеру и вспышку не схватить */
  cameraLocked: boolean;
  guides: Guides;
  pxPerMm: number;
  start: CanvasDragStart;
  /** Выбор картинки с клавиатуры: Tab до неё (фокус) или Enter / пробел */
  onSelect: (id: string) => void;
  /** Нажатие на пустой чехол: вся его поверхность — кнопка */
  onEmptyClick?: () => void;
};

const CORNERS = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
];

/** Слой редактора поверх чехла: направляющие, области захвата, рамка выделения и ручки. В PNG не попадает */
export default function EditorOverlay({
  phone,
  camera,
  flash,
  layers,
  selected,
  cameraSelected,
  flashSelected,
  cameraLocked,
  guides,
  pxPerMm,
  start,
  onSelect,
  onEmptyClick,
}: EditorOverlayProps) {
  // Ручки и обводки — постоянного размера на экране
  const handle = HANDLE_PX / pxPerMm;
  const stroke = 1.5 / pxPerMm;
  const dash = `${stroke * 4} ${stroke * 3}`;

  return (
    <g className={NO_EXPORT}>
      {guides.x && (
        <line
          className="case-guide"
          x1={phone.width / 2}
          x2={phone.width / 2}
          y1={0}
          y2={phone.height}
          strokeWidth={stroke}
        />
      )}
      {guides.y && (
        <line
          className="case-guide"
          y1={phone.height / 2}
          y2={phone.height / 2}
          x1={0}
          x2={phone.width}
          strokeWidth={stroke}
        />
      )}

      {/* Пустой чехол целиком — кнопка выбора файла; вырез лежит выше и нажимается сам по себе */}
      {!layers.length && onEmptyClick && (
        <rect
          className="case-empty-hit"
          width={phone.width}
          height={phone.height}
          rx={phone.radius}
          tabIndex={0}
          role="button"
          aria-label="Выбрать картинку"
          onClick={onEmptyClick}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onEmptyClick();
            }
          }}
        />
      )}

      {/* Невидимые области для захвата картинок: верхняя картинка — последняя.
          Они же доступны по Tab: фокус выделяет картинку, следующий Tab ведёт к её инструментам */}
      {layers.map((layer) => (
        <rect
          key={layer.id}
          className={layer.id === selected?.id ? "layer-hit is-selected" : "layer-hit"}
          tabIndex={0}
          role="button"
          aria-label={`Картинка ${layer.name}`}
          aria-pressed={layer.id === selected?.id}
          onFocus={() => onSelect(layer.id)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              onSelect(layer.id);
            }
          }}
          transform={layerTransform(layer)}
          x={-layer.width / 2}
          y={-layer.height / 2}
          width={layer.width}
          height={layer.height}
          onPointerDown={(event) => start.move(event, layer)}
        />
      ))}

      {/* Вырез поверх картинок — его можно схватить даже на картинке */}
      {!cameraLocked && (
        <CameraRect
          camera={camera}
          grow={CAMERA_RIM}
          className="camera-hit"
          onPointerDown={start.camera}
        />
      )}
      {/* Вспышка над вырезом камеры: она мелкая, и её можно схватить, даже когда она внутри выреза.
          Область захвата не меньше FLASH_HIT_PX — под палец */}
      {flash && !cameraLocked && (
        <FlashCircle
          flash={flash}
          grow={Math.max(CAMERA_RIM, FLASH_HIT_PX / pxPerMm - flash.diameter / 2)}
          className="flash-hit"
          onPointerDown={(event) => start.flash(event, flash)}
        />
      )}
      {flash && flashSelected && !cameraLocked && (
        <FlashCircle
          flash={flash}
          grow={CAMERA_RIM + 4 / pxPerMm}
          className="selection-box"
          strokeWidth={stroke}
          strokeDasharray={dash}
        />
      )}
      {cameraSelected && !cameraLocked && (
        <CameraRect
          camera={camera}
          grow={CAMERA_RIM + 4 / pxPerMm}
          className="selection-box"
          strokeWidth={stroke}
          strokeDasharray={dash}
        />
      )}

      {selected && (
        <g transform={layerTransform(selected)}>
          <rect
            className="selection-box"
            x={-selected.width / 2}
            y={-selected.height / 2}
            width={selected.width}
            height={selected.height}
            strokeWidth={stroke}
            strokeDasharray={dash}
          />
          <line
            className="selection-box"
            x1={0}
            x2={0}
            y1={-selected.height / 2}
            y2={-selected.height / 2 - ROTATE_OFFSET_PX / pxPerMm}
            strokeWidth={stroke}
          />
          <circle
            className="handle handle-rotate"
            cx={0}
            cy={-selected.height / 2 - ROTATE_OFFSET_PX / pxPerMm}
            r={handle * 0.6}
            strokeWidth={stroke}
            onPointerDown={(event) => start.rotate(event, selected)}
          />
          {CORNERS.map((corner) => (
            <rect
              key={`${corner.x}${corner.y}`}
              className={`handle ${corner.x === corner.y ? "handle-nwse" : "handle-nesw"}`}
              x={(corner.x * selected.width) / 2 - handle / 2}
              y={(corner.y * selected.height) / 2 - handle / 2}
              width={handle}
              height={handle}
              rx={handle * 0.2}
              strokeWidth={stroke}
              onPointerDown={(event) => start.resize(event, selected, corner)}
            />
          ))}
        </g>
      )}
    </g>
  );
}

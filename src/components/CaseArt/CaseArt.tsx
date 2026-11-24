import { type CaseDesign, frameOf } from "@/lib/caseDesign";
import CameraBlock from "./CameraBlock";
import CameraRect, { CAMERA_RIM } from "./CameraRect";
import LayerImage, { layerTransform } from "./LayerImage";
import "./CaseArt.css";

type CaseArtProps = {
  design: CaseDesign;
  /** id маски картинок: уникальный на странице, миниатюр может быть много */
  maskId: string;
  /** Толщина контура чехла, мм */
  outlineWidth: number;
};

/** Сам чехол, как он попадёт в PNG: основа, картинки внутри рамки, бортик, вырез под камеру и контур */
export default function CaseArt({
  design: { phone, camera, layers },
  maskId,
  outlineWidth,
}: CaseArtProps) {
  const frame = frameOf(phone);
  return (
    <>
      <defs>
        {/* Белое — где картинку видно: чехол минус вырез под камеру с бортиком */}
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={phone.width}
          height={phone.height}>
          <rect
            x={frame}
            y={frame}
            width={phone.width - frame * 2}
            height={phone.height - frame * 2}
            rx={Math.max(phone.radius - frame, 0)}
            className="mask-open"
          />
          <CameraRect
            camera={camera}
            grow={CAMERA_RIM}
            className="mask-hole"
          />
        </mask>
      </defs>

      <rect
        className="case-base"
        width={phone.width}
        height={phone.height}
        rx={phone.radius}
      />

      <g mask={`url(#${maskId})`}>
        {layers.map((layer) => (
          <g
            key={layer.id}
            transform={layerTransform(layer)}>
            <LayerImage layer={layer} />
          </g>
        ))}
      </g>

      {/* Рамка (бортик) по краю чехла */}
      {frame > 0 && (
        <rect
          className="case-frame"
          x={frame / 2}
          y={frame / 2}
          width={phone.width - frame}
          height={phone.height - frame}
          rx={Math.max(phone.radius - frame / 2, 0)}
          strokeWidth={frame}
        />
      )}

      <CameraBlock camera={camera} />

      <rect
        className="case-outline"
        width={phone.width}
        height={phone.height}
        rx={phone.radius}
        strokeWidth={outlineWidth}
      />
    </>
  );
}

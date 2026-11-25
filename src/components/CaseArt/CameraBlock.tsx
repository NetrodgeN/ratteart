import { lensesFor } from "@/lib/cameraLenses";
import type { Camera } from "@/lib/caseDesign";
import CameraRect, { CAMERA_RIM } from "./CameraRect";

/** Вырез под камеру: бортик, тёмный блок и объективы */
export default function CameraBlock({ camera }: { camera: Camera }) {
  return (
    <g className="case-camera-block">
      <CameraRect
        camera={camera}
        grow={CAMERA_RIM}
        className="camera-rim"
      />
      <CameraRect
        camera={camera}
        className="camera-hole"
      />
      {lensesFor(camera).map((lens, index) => (
        <g key={index}>
          <circle
            className="camera-lens"
            cx={lens.cx}
            cy={lens.cy}
            r={lens.r}
          />
          <circle
            className="camera-glass"
            cx={lens.cx}
            cy={lens.cy}
            r={lens.r * 0.45}
          />
          <circle
            className="camera-glint"
            cx={lens.cx - lens.r * 0.25}
            cy={lens.cy - lens.r * 0.25}
            r={lens.r * 0.12}
          />
        </g>
      ))}
    </g>
  );
}

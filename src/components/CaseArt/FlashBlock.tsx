import { CUTOUT_RIM, type Flash } from "@/lib/caseDesign";
import FlashCircle from "./FlashCircle";

/** Вырез под вспышку: бортик как у камеры и светлое стекло вспышки */
export default function FlashBlock({ flash }: { flash: Flash }) {
  return (
    <g className="case-flash">
      <FlashCircle
        flash={flash}
        grow={CUTOUT_RIM}
        className="camera-rim"
      />
      <FlashCircle
        flash={flash}
        className="flash-glass"
      />
      <FlashCircle
        flash={flash}
        grow={-flash.diameter * 0.22}
        className="flash-led"
      />
    </g>
  );
}

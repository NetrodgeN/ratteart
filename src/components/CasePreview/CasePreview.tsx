import { memo, useId } from "react";
import CaseArt from "@/components/CaseArt/CaseArt";
import type { CaseDesign } from "@/lib/caseDesign";

/** Отступ вокруг чехла под обводку, мм */
const PAD = 1;

type CasePreviewProps = {
  design: CaseDesign;
  /** Тот же <svg> для экспорта в PNG (src/lib/exportCasePng.ts) */
  svgRef?: React.Ref<SVGSVGElement>;
  className?: string;
};

/** Миниатюра чехла: только картинка, без ручек и обработчиков. Редактор — CaseEditor */
function CasePreview({ design, svgRef, className }: CasePreviewProps) {
  const { phone } = design;
  const maskId = `case-mask-${useId().replace(/:/g, "")}`;
  return (
    <svg
      ref={svgRef}
      className={["case-canvas", className].filter(Boolean).join(" ")}
      viewBox={`${-PAD} ${-PAD} ${phone.width + PAD * 2} ${phone.height + PAD * 2}`}
      role="img"
      aria-label="Предпросмотр чехла">
      <CaseArt
        design={design}
        maskId={maskId}
        outlineWidth={0.8}
      />
    </svg>
  );
}

/* memo: перетаскивание на холсте перерисовывает конструктор каждый кадр, а макеты вариантов при этом
   те же объекты — миниатюры (на слабых телефонах заметно) не перерисовываются */
export default memo(CasePreview);

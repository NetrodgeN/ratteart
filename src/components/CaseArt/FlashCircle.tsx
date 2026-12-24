import type { Flash } from "@/lib/caseDesign";

/** Круг выреза под вспышку, расширенный на grow мм: для маски, бортика, захвата и рамки выделения */
export default function FlashCircle({
  flash,
  grow = 0,
  ...props
}: { flash: Flash; grow?: number } & React.SVGProps<SVGCircleElement>) {
  return (
    <circle
      cx={flash.cx}
      cy={flash.cy}
      r={flash.diameter / 2 + grow}
      {...props}
    />
  );
}

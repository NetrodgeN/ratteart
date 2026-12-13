"use client";

import RangeField from "@/components/RangeField/RangeField";
import type { Flash, PhoneSize } from "@/lib/caseDesign";
import { FLASH_LIMITS, resizeFlash } from "@/lib/flash";

/** Ползунок диаметра выреза под вспышку. onChange — «вживую»; onStart — перед началом (для «Отменить») */
export default function FlashSizeField({
  flash,
  phone,
  disabled = false,
  onStart,
  onChange,
}: {
  flash: Flash;
  phone: PhoneSize;
  disabled?: boolean;
  onStart: () => void;
  onChange: (flash: Flash) => void;
}) {
  return (
    <RangeField
      label="Диаметр вспышки"
      value={flash.diameter}
      min={FLASH_LIMITS.min}
      max={FLASH_LIMITS.max}
      disabled={disabled}
      onStart={onStart}
      onChange={(diameter) => onChange(resizeFlash(flash, diameter, phone))}
    />
  );
}

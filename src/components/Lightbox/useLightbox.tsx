"use client";

import { type ComponentProps, type ReactNode, useState } from "react";
import Lightbox, { type LightboxImage } from "./Lightbox";

type LightboxOptions<T extends LightboxImage> = Pick<
  ComponentProps<typeof Lightbox<T>>,
  "caption" | "actions"
> & {
  /** Индекс картинки, открытой сразу (например, по ссылке) */
  initialOpen?: number;
};

/** Просмотр картинок items во весь экран. open(index) открывает картинку,
    lightbox нужно вывести в разметке владельца (пока закрыт — это null) */
export function useLightbox<T extends LightboxImage>(
  items: T[],
  { initialOpen, caption, actions }: LightboxOptions<T> = {},
): { open: (index: number) => void; lightbox: ReactNode } {
  const [openIndex, setOpenIndex] = useState<number | null>(initialOpen ?? null);

  // Список мог сократиться, пока просмотр открыт: закрываем, а не падаем на пустой картинке
  const lightbox =
    openIndex !== null && openIndex < items.length ? (
      <Lightbox
        items={items}
        index={openIndex}
        onIndexChange={setOpenIndex}
        onClose={() => setOpenIndex(null)}
        caption={caption}
        actions={actions}
      />
    ) : null;

  return { open: setOpenIndex, lightbox };
}

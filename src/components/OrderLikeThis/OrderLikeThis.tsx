"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/Button/Button";
import { goals } from "@/lib/analyticsGoals";
import { asset } from "@/lib/asset";
import type { PortfolioItem } from "@/lib/content";
import { orderDraftStore, updateOrderDraft } from "@/lib/orderDraft";
import { referencesStore } from "@/lib/referencesStore";

/** «Хочу похожий» в просмотре работы: фото уходит в референсы заказа, строка о работе дописывается к идее.
    Не получилось приложить (лимит, сеть) — всё равно ведём в заказ: картинку можно приложить там */
export default function OrderLikeThis({ item }: { item: PortfolioItem }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const order = async () => {
    setBusy(true);
    goals.wantSimilar();
    const name = `${item.title}.${item.src.split(".").pop() ?? "jpg"}`;
    try {
      const { items } = await referencesStore.loaded();
      const already = items.some((reference) => reference.name === name);
      if (!already) {
        const response = await fetch(asset(item.src));
        if (response.ok) {
          const blob = await response.blob();
          await referencesStore.add([new File([blob], name, { type: blob.type })]);
        }
      }
    } catch {
      // Сеть или сжатие — заказ важнее картинки
    }
    // Каждая выбранная работа — своей строкой в идее; повторно та же не дописывается
    const line = `Хочу похожий на «${item.title}»`;
    const idea = orderDraftStore.get()?.idea.trim() ?? "";
    if (!idea.split("\n").includes(line))
      updateOrderDraft({ idea: idea ? `${idea}\n${line}` : line });
    router.push("/order");
  };

  return (
    <Button
      color="ink"
      size="sm"
      disabled={busy}
      onClick={() => void order()}>
      Хочу похожий
    </Button>
  );
}

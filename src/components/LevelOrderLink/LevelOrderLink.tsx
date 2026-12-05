"use client";

import Link from "next/link";
import Icon from "@/components/Icon/Icon";
import type { LevelId } from "@/lib/content";
import { updateOrderDraft } from "@/lib/orderDraft";
import "./LevelOrderLink.css";

/** «Заказать» на карточке уровня: перед переходом записывает уровень в черновик заявки,
    и форма открывается с ним. Через черновик, а не ?level= — тогда выбор в форме ничто не перебьёт */
export default function LevelOrderLink({ level, title }: { level: LevelId; title: string }) {
  return (
    <Link
      href="/order"
      className="level-order-link"
      aria-label={`Заказать роспись уровня «${title}»`}
      onClick={() => updateOrderDraft({ level })}>
      Заказать
      <Icon name="arrowRight" />
    </Link>
  );
}

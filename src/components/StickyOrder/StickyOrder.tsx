"use client";

import { useSyncExternalStore } from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import { formatPrice } from "@/lib/formatPrice";
import "./StickyOrder.css";

/* Плашка видна, когда hero (с его кнопкой заказа) ушёл вверх, а подвал и кнопка заказа в QuestMenu
   не в кадре — две одинаковые кнопки на одном экране не нужны.
   Состояние — внешнее (IntersectionObserver), поэтому useSyncExternalStore, а не useEffect + setState */
let heroGone = false;
let footerShown = false;
let questOrderShown = false;

function subscribe(onChange: () => void) {
  const hero = document.querySelector(".hero");
  const footer = document.querySelector(".site-footer");
  const questOrder = document.querySelector(".quest--idea .quest-button");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === hero) {
        heroGone = !entry.isIntersecting && entry.boundingClientRect.bottom < 0;
      } else if (entry.target === footer) {
        footerShown = entry.isIntersecting;
      } else {
        questOrderShown = entry.isIntersecting;
      }
    }
    onChange();
  });
  if (hero) observer.observe(hero);
  if (footer) observer.observe(footer);
  if (questOrder) observer.observe(questOrder);
  return () => observer.disconnect();
}

const isShown = () => heroGone && !footerShown && !questOrderShown;

/** Кнопка заказа внизу экрана телефона на главной — в зоне большого пальца, пока листаешь работы и шаги.
    На компьютере не нужна: там кнопка заказа всегда в шапке */
export default function StickyOrder({ startPrice }: { startPrice: number | null }) {
  const shown = useSyncExternalStore(subscribe, isShown, () => false);
  return (
    <div
      className="sticky-order"
      data-shown={shown}
      inert={!shown}>
      <Button
        color="green"
        fullWidth
        href="/order"
        iconStart={<Icon name="brush" />}>
        Заказать роспись
      </Button>
      {startPrice !== null && (
        <span className="sticky-order-price">от {formatPrice(startPrice)}</span>
      )}
    </div>
  );
}

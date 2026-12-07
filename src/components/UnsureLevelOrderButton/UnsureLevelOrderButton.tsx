"use client";

import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import { updateOrderDraft } from "@/lib/orderDraft";

/** «Заказать роспись» под фразой «Не знаешь, какой уровень твой?»: перед переходом ставит в черновике
    «Пока не знаю», иначе форма открылась бы с уровнем, выбранным раньше на карточке */
export default function UnsureLevelOrderButton() {
  return (
    <Button
      color="ink"
      size="lg"
      href="/order"
      iconEnd={<Icon name="arrowRight" />}
      onClick={() => updateOrderDraft({ level: "" })}>
      Заказать роспись
    </Button>
  );
}

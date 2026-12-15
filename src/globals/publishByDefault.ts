import type { GlobalBeforeOperationHook } from "payload";

/** Для глобалов с черновиками. Черновик (автосохранение, «Сохранить черновик») приходит с флагом
    draft, «Опубликовать» — с _status: "published". Запрос без того и другого (API, тесты, seed)
    Payload сливает с последней версией и берёт её статус: после черновика документ так и оставался
    черновиком и пропадал из публичного API. Поэтому сохранение не-черновика без статуса — публикация.
    Хук до операции: в beforeChange статус уже подставлен из последней версии */
export const publishByDefault: GlobalBeforeOperationHook = ({ args, operation }) => {
  if (operation !== "update" || args.draft || !args.data || args.data._status) return args;
  return { ...args, data: { ...args.data, _status: "published" } };
};

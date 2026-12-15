import { APIError, type GlobalBeforeOperationHook, type GlobalConfig } from "payload";
import { publishedOrLoggedIn } from "../access";

/** Черновик (автосохранение, «Сохранить черновик») приходит с флагом draft, «Опубликовать» —
    с _status: "published". Запрос без того и другого (API, тесты, seed) Payload сливает с последней
    версией и берёт её статус: после черновика документ так и оставался черновиком и пропадал из
    публичного API. Поэтому сохранение не-черновика без статуса — публикация.
    «Отменить публикацию» — сохранение не-черновика с _status: "draft". Страница сайта без
    опубликованной версии не существует: сайт показывал бы её как прежде, а админка — «Черновик».
    Поэтому запрещаем; выбросить правки — «Вернуться к опубликованному».
    Хук до операции: в beforeChange статус уже подставлен из последней версии */
export const keepPublished: GlobalBeforeOperationHook = ({ args, operation }) => {
  if (operation !== "update" || args.draft || !args.data) return args;
  if (args.data._status === "draft") {
    throw new APIError(
      "Страницу сайта нельзя снять с публикации. Чтобы выбросить правки, нажми «Вернуться к опубликованному».",
      400,
      undefined,
      true,
    );
  }
  if (args.data._status) return args;
  return { ...args, data: { ...args.data, _status: "published" } };
};

/** Глобал-страница с Live Preview: справа от полей страница сайта path с черновиком, правки копятся
    в черновике (автосохранение) и попадают на сайт только по «Опубликовать изменения».
    Страница сайта сама решает, показать ли черновик: isPreview в src/lib/content.ts */
export const withLivePreview = (path: `/${string}`, config: GlobalConfig): GlobalConfig => ({
  ...config,
  admin: { ...config.admin, livePreview: { url: `${path}?preview` } },
  versions: { max: 20, drafts: { autosave: true } },
  // Обход бага Payload 3.93: админка ищет опубликованную версию с select { updatedAt } и проверяет
  // её _status, которого в выборке нет. Без этого при черновике статус «Черновик» вместо «Изменено»
  // и нет ссылки «Вернуться к опубликованному» (getVersions в @payloadcms/next)
  forceSelect: { _status: true },
  hooks: {
    ...config.hooks,
    beforeOperation: [...(config.hooks?.beforeOperation ?? []), keepPublished],
  },
  access: { ...config.access, read: publishedOrLoggedIn },
});

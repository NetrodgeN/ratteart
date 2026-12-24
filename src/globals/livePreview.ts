import {
  APIError,
  type DataFromGlobalSlug,
  type GlobalBeforeOperationHook,
  type GlobalBeforeValidateHook,
  type GlobalConfig,
  type GlobalSlug,
  type Payload,
} from "payload";
import { publishedOrLoggedIn } from "../access";

/** Глобалы-страницы с черновиками: у остальных (например, «Оператора») статуса нет */
type PageSlug = {
  [S in GlobalSlug]: DataFromGlobalSlug<S> extends { _status?: unknown } ? S : never;
}[GlobalSlug];

/** Ошибка для админки: текст показывается во всплывающем сообщении */
const refuse = (message: string) => new APIError(message, 400, undefined, true);

/** Черновик (автосохранение, «Сохранить черновик») приходит с флагом draft, «Опубликовать» —
    с _status: "published". Запрос без того и другого (API, тесты, seed) Payload сливает с последней
    версией и берёт её статус: после черновика документ так и оставался черновиком и пропадал из
    публичного API. Поэтому сохранение не-черновика без статуса — публикация, но только если
    неопубликованного черновика нет (refuseStatuslessOverDraft).
    Опубликованную запись нельзя сделать черновиком: сайт читает её в обход прав и показывал бы
    черновое содержимое, а публичный API и админка — «нет страницы»/«Черновик». Так делают
    «Отменить публикацию» (update с _status: "draft") и восстановление черновой версии
    (restoreVersion пишет версию прямо в основную запись). Выбросить правки — «Вернуться
    к опубликованному». Хук до операции: в beforeChange статус уже подставлен из последней версии */
export const keepPublished: GlobalBeforeOperationHook = async ({
  args,
  global,
  operation,
  req,
}) => {
  if (operation === "restoreVersion") {
    const version = args.draft
      ? undefined
      : await req.payload.findGlobalVersionByID({
          slug: global.slug as PageSlug,
          id: String(args.id),
          depth: 0,
          req,
        });
    if (args.draft || version?.version._status === "draft") {
      throw refuse(
        "Восстановить можно только опубликованную версию: черновая заменила бы страницу на сайте.",
      );
    }
    return args;
  }
  if (operation !== "update" || args.draft || !args.data) return args;
  if (args.data._status === "draft") {
    throw refuse(
      "Страницу сайта нельзя снять с публикации. Чтобы выбросить правки, нажми «Вернуться к опубликованному».",
    );
  }
  if (args.data._status) return args;
  req.context[statuslessSave(global.slug)] = true;
  return { ...args, data: { ...args.data, _status: "published" } };
};

const statuslessSave = (slug: string) => `keepPublished:statusless:${slug}`;

/** Основа сохранения — последняя версия: при неопубликованном черновике правка без статуса выпустила
    бы на сайт и все его поля, а не только переданные. Опубликованное как основа тоже не годится:
    черновик пропал бы из админки. Пусть отправитель решит сам: _status: "published" публикует
    черновик с правкой, «Вернуться к опубликованному» выбрасывает его.
    Проверяем здесь, а не в keepPublished: originalDoc — та самая основа, которую Payload уже прочитал
    для слияния, так что черновик, сохранённый между проверкой и чтением, не проскочит */
export const refuseStatuslessOverDraft: GlobalBeforeValidateHook = ({
  global,
  originalDoc,
  req,
}) => {
  const key = statuslessSave(global.slug);
  if (!req.context[key]) return;
  delete req.context[key];
  // Записи ещё нет (пустая база, seed): статус в originalDoc — значение по умолчанию «draft»
  const base = originalDoc as { _status?: string; updatedAt?: string } | undefined;
  if (base?.updatedAt && base._status === "draft") {
    throw refuse(
      "Есть неопубликованный черновик: правка без статуса опубликовала бы и его. Опубликуй изменения или вернись к опубликованному.",
    );
  }
};

/** Записи глобалов-страниц, созданные до включения черновиков, получают статус «Черновик» (значение
    колонки по умолчанию) и пропадают из публичного API. Опознаём их по пустой истории версий: после
    любого сохранения в админке версия есть, и статусом управляет админка. Такую запись публикуем
    без изменения данных. Вызывается из onInit (src/payload.config.ts) — при каждом старте */
export async function publishPagesFromBeforeDrafts(payload: Payload) {
  for (const global of payload.config.globals) {
    if (!global.custom?.livePreviewPage) continue;
    const slug = global.slug as PageSlug;
    const doc = await payload.findGlobal({ slug, depth: 0 });
    // Записи ещё нет (пустая база до seed) или она уже опубликована
    if (!doc.updatedAt || doc._status === "published") continue;
    const { totalDocs } = await payload.countGlobalVersions({ global: slug });
    if (totalDocs > 0) continue;
    await payload.updateGlobal({ slug, data: { _status: "published" }, depth: 0 });
    payload.logger.info(`«${slug}»: запись до черновиков опубликована`);
  }
}

/** Глобал-страница с Live Preview: справа от полей страница сайта path с черновиком, правки копятся
    в черновике (автосохранение) и попадают на сайт только по «Опубликовать изменения».
    Страница сайта сама решает, показать ли черновик: isPreview в src/lib/content.ts */
export const withLivePreview = (path: `/${string}`, config: GlobalConfig): GlobalConfig => ({
  ...config,
  // Метка для publishPagesFromBeforeDrafts
  custom: { ...config.custom, livePreviewPage: true },
  admin: { ...config.admin, livePreview: { url: `${path}?preview` } },
  versions: { max: 20, drafts: { autosave: true } },
  // Обход бага Payload 3.93: админка ищет опубликованную версию с select { updatedAt } и проверяет
  // её _status, которого в выборке нет. Без этого при черновике статус «Черновик» вместо «Изменено»
  // и нет ссылки «Вернуться к опубликованному» (getVersions в @payloadcms/next)
  forceSelect: { _status: true },
  hooks: {
    ...config.hooks,
    beforeOperation: [...(config.hooks?.beforeOperation ?? []), keepPublished],
    beforeValidate: [...(config.hooks?.beforeValidate ?? []), refuseStatuslessOverDraft],
  },
  access: { ...config.access, read: publishedOrLoggedIn },
});

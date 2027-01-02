import { sql } from "@payloadcms/db-postgres/drizzle";
import type {
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionConfig,
} from "payload";
import { APIError } from "payload";
import { orderLevels } from "../lib/orderLevels";
import { newOrderNumber } from "../lib/orderNumber";
import { requestTransaction } from "../lib/requestTransaction";
import { closedAtFor, isDueForDeletion } from "../lib/orderRetention";
import { releaseProduct, switchProductStatus } from "../lib/productStatus";
import { failedDeliveries, stopDelivery } from "../lib/telegramOutbox";
import { isLoggedIn } from "../access";

export const orderStatuses = [
  { label: "Новый", value: "new" },
  { label: "Обсуждение", value: "discussion" },
  { label: "Эскиз", value: "sketch" },
  { label: "Роспись", value: "painting" },
  { label: "Готов", value: "ready" },
  { label: "Отправлен", value: "shipped" },
  { label: "Отменён", value: "cancelled" },
];

/** Через сколько суток заказ в статусе «Новый» помечается «Клиент не написал?» */
export const NO_REPLY_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

const relationId = (value: unknown): number | undefined => {
  if (typeof value === "number") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "number")
    return value.id;
  return undefined;
};

/**
 * Готовый чехол следует за отменой заказа: «Отменён» возвращает его из брони на витрину,
 * выход из «Отменён» бронирует снова. Проданный чехол и бронь другого активного заказа не трогаем
 */
const syncProductWithCancel: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  operation,
  req,
}) => {
  if (operation !== "update" || !originalDoc) return data;
  const before = originalDoc.status;
  const after = data.status ?? before;
  if (before === after) return data;

  const productId = relationId(data.product ?? originalDoc.product);
  if (!productId) return data;

  if (after === "cancelled") {
    // Предупреждение значит, что при выходе из прошлой отмены чехол уже был занят: бронь не наша, не снимаем
    if (originalDoc.productWarning) {
      data.productWarning = null;
      return data;
    }
    // Не снимаем, если чехол нужен другому активному заказу (например, второй заказ на него завели в админке)
    await releaseProduct(req, productId, originalDoc.id);
    data.productWarning = null;
  } else if (before === "cancelled") {
    if (await switchProductStatus(req, productId, "available", "reserved")) {
      data.productWarning = null;
    } else {
      const product = await req.payload.findByID({
        collection: "products",
        id: productId,
        depth: 0,
        disableErrors: true,
        req,
      });
      const title = product?.title ? `«${product.title}» ` : "";
      data.productWarning = `Чехол ${title}уже недоступен — договоритесь с клиентом о другом`;
    }
  }
  return data;
};

/**
 * Удалённый заказ больше не держит бронь: чехол возвращается на витрину. Не трогаем его, если заказ отправлен
 * (чехол уже у клиента), отменён (бронь сняла отмена) или бронь чужая (`productWarning`)
 */
const releaseDeletedOrderProduct: CollectionAfterDeleteHook = async ({ doc, req }) => {
  if (doc.status === "shipped" || doc.status === "cancelled" || doc.productWarning) return;
  const productId = relationId(doc.product);
  if (productId) await releaseProduct(req, productId, doc.id);
};

/** Номер всегда выбирает сервер. Блокировка действует до фиксации или отката вставки. */
const setOrderNumber: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  const tx = await requestTransaction(req);
  if (!tx) throw new Error("Для выдачи номера заказа нужна транзакция");
  data.id = await newOrderNumber(async (id) => {
    // Если номер уже выбирает другая заявка, сразу пробуем следующий.
    const lock = await tx.execute(sql`
      SELECT pg_try_advisory_xact_lock('orders'::regclass::int, ${id}) AS acquired
    `);
    if (!lock.rows[0].acquired) return true;
    // Отдельный запрос видит заказ, зафиксированный до получения блокировки.
    const { totalDocs } = await req.payload.count({
      collection: "orders",
      where: { id: { equals: id } },
      req,
    });
    return totalDocs > 0;
  });
  return data;
};

const setClosedAt: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const status = data.status ?? originalDoc?.status;
  data.closedAt = closedAtFor(status, data.closedAt ?? originalDoc?.closedAt);
  return data;
};

/**
 * Файлы заказа удаляются вместе с ним. Хук работает в обход прав (напрямую файлы удаляет только администратор)
 * и после удаления самого заказа: файл, выбранный ещё и в другом заказе, остаётся ему
 */
const deleteOrderFiles: CollectionAfterDeleteHook = async ({ doc, req }) => {
  const ids = [doc.preview, ...(doc.sources ?? []), ...(doc.references ?? [])]
    .map(relationId)
    .filter((id) => id !== undefined);
  if (!ids.length) return;

  const { docs } = await req.payload.find({
    collection: "orders",
    where: {
      or: [{ preview: { in: ids } }, { sources: { in: ids } }, { references: { in: ids } }],
    },
    depth: 0,
    pagination: false,
    req,
  });
  const used = new Set(
    docs.flatMap((order) =>
      [order.preview, ...(order.sources ?? []), ...(order.references ?? [])].map(relationId),
    ),
  );
  const orphaned = ids.filter((id) => !used.has(id));
  if (!orphaned.length) return;

  // Через where: при массовом удалении общий файл двух заказов мог уже удалить соседний — это не ошибка
  const { errors } = await req.payload.delete({
    collection: "order-files",
    where: { id: { in: orphaned } },
    req,
  });
  if (errors.length) {
    req.payload.logger.error({ errors }, `Не удалены файлы заказа ${doc.id}`);
    throw new APIError("Не удалось удалить файлы заказа. Сообщи разработчику.", 500, null, true);
  }
};

/** Заказы с сайта. Создаются формой /order (Server Action), читают и меняют только вошедшие в админку */
export const Orders: CollectionConfig = {
  slug: "orders",
  labels: { singular: "Заказ", plural: "Заказы" },
  // Копия заказа ссылалась бы на те же файлы, что и оригинал
  disableDuplicate: true,
  admin: {
    useAsTitle: "name",
    defaultColumns: ["id", "name", "email", "status", "attention", "createdAt"],
    listSearchableFields: ["id", "name", "email"],
    group: "Заказы",
  },
  defaultSort: "-createdAt",
  hooks: {
    beforeChange: [setOrderNumber, setClosedAt, syncProductWithCancel],
    afterDelete: [releaseDeletedOrderProduct, deleteOrderFiles],
    afterOperation: [
      async ({ operation, result, req }) => {
        if (operation !== "find") return;
        const failed = await failedDeliveries(
          req.payload,
          result.docs.map((doc) => Number(doc.id)),
        );
        for (const doc of result.docs) {
          if (failed.has(Number(doc.id)))
            doc.attention = [doc.attention, "Ошибка доставки в Telegram"]
              .filter(Boolean)
              .join(" · ");
        }
      },
    ],
    afterChange: [
      async ({ req, doc, previousDoc }) => {
        if (previousDoc?.status === "new" && doc.status !== "new") await stopDelivery(req, doc.id);
        return doc;
      },
    ],
  },
  access: {
    create: isLoggedIn,
    read: isLoggedIn,
    update: isLoggedIn,
    delete: isLoggedIn,
  },
  fields: [
    {
      name: "telegramDelivery",
      type: "ui",
      admin: {
        position: "sidebar",
        components: { Field: "/components/TelegramField/TelegramField" },
      },
    },
    {
      name: "status",
      label: "Статус",
      type: "select",
      required: true,
      defaultValue: "new",
      options: orderStatuses,
      index: true,
      admin: { position: "sidebar" },
    },
    {
      // Считается при чтении: хранить нечего, а дата «старше трёх суток» меняется сама собой
      name: "attention",
      label: "Внимание",
      type: "text",
      virtual: true,
      admin: { position: "sidebar", readOnly: true, condition: (data) => Boolean(data?.attention) },
      hooks: {
        afterRead: [
          ({ siblingData }) => {
            if (isDueForDeletion(siblingData ?? {})) return "Пора удалить";
            const created = Date.parse(siblingData?.createdAt ?? "");
            const stale =
              siblingData?.status === "new" && created < Date.now() - NO_REPLY_DAYS * DAY_MS;
            return stale ? "Клиент не написал?" : "";
          },
        ],
      },
    },
    {
      // Ставится хуком при переходе в «Отправлен» или «Отменён»; от неё считается срок хранения
      name: "closedAt",
      label: "Закрыт",
      type: "date",
      admin: {
        position: "sidebar",
        readOnly: true,
        condition: (data) => Boolean(data?.closedAt),
        date: { displayFormat: "dd.MM.yyyy" },
      },
    },
    {
      name: "productWarning",
      label: "Готовый чехол",
      // textarea, а не text: длинное предупреждение в узком сайдбаре иначе обрезается
      type: "textarea",
      admin: {
        position: "sidebar",
        readOnly: true,
        condition: (data) => Boolean(data?.productWarning),
      },
    },
    {
      name: "notes",
      label: "Заметки художника",
      type: "textarea",
      admin: { position: "sidebar", description: "Клиент их не видит" },
    },
    {
      type: "row",
      fields: [
        { name: "name", label: "Имя", type: "text", required: true },
        {
          // Обязателен для новых заявок (проверяет Server Action); у старых заказов пуст — у них есть «Контакт»
          name: "email",
          label: "Email",
          type: "email",
          admin: { description: "Запасной канал, если клиент не написал в Telegram" },
        },
        {
          // Необязателен: клиент сам пишет Соне, а ник нужен, чтобы найти его, если не написал
          name: "telegram",
          label: "Telegram",
          type: "text",
          admin: { description: "Ник без @ (в старых заявках мог остаться пустым)" },
        },
      ],
    },
    {
      // Заказы до появления email: свободный текст «@ник или почта». Новые заявки его не заполняют
      name: "contact",
      label: "Контакт",
      type: "text",
      admin: { readOnly: true, condition: (data) => Boolean(data?.contact) },
    },
    {
      type: "row",
      fields: [
        { name: "phoneModel", label: "Модель телефона", type: "text" },
        { name: "level", label: "Уровень сложности", type: "select", options: orderLevels },
      ],
    },
    {
      name: "product",
      label: "Готовый чехол",
      type: "relationship",
      relationTo: "products",
      admin: { description: "Заполнено, если клиент покупает готовый чехол с витрины /shop" },
    },
    // Необязательна: в заявке на свой дизайн пожелания можно не писать
    { name: "idea", label: "Идея", type: "textarea" },
    {
      name: "preview",
      label: "Превью макета из конструктора",
      type: "upload",
      relationTo: "order-files",
    },
    {
      name: "sources",
      label: "Картинки клиента из конструктора",
      type: "upload",
      relationTo: "order-files",
      hasMany: true,
    },
    {
      // Приложены клиентом к заявке на свой дизайн; с картинками макета не смешиваются
      name: "references",
      label: "Референсы клиента",
      type: "upload",
      relationTo: "order-files",
      hasMany: true,
    },
    {
      // Технические данные макета: художнику обычно хватает превью, поэтому свёрнуто
      type: "collapsible",
      label: "Макет: размеры и расположение картинок",
      admin: { initCollapsed: true },
      fields: [{ name: "design", label: "Макет", type: "json", admin: { readOnly: true } }],
    },
    {
      name: "consentAt",
      label: "Согласие на обработку персональных данных",
      type: "date",
      required: true,
      // Отметку о согласии не меняют ни в админке, ни через API
      access: { update: () => false },
      admin: {
        readOnly: true,
        position: "sidebar",
        date: { pickerAppearance: "dayAndTime", displayFormat: "dd.MM.yyyy, HH:mm" },
      },
    },
    {
      // Пишет только Server Action (Local API идёт в обход прав): что клиент принял, знает лишь сервер.
      // Пусто у заказов, созданных до появления поля или не формой сайта
      name: "consentVersion",
      label: "Редакция согласия",
      type: "text",
      access: { create: () => false, update: () => false },
      admin: {
        readOnly: true,
        position: "sidebar",
        condition: (data) => Boolean(data?.consentVersion),
        description: "Дата редакции текста /consent, который принял клиент",
      },
    },
  ],
};

import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from "payload";
import { CONSENT_VERSION } from "./consentVersion";
import type { OrderRequest } from "./orderRequest";
import { switchProductStatus } from "./productStatus";

/**
 * Сохраняет заявку: файлы, бронь готового чехла и заказ. Либо есть и заказ, и бронь, либо нет ни того, ни другого:
 * они в одной транзакции. Файлы пишутся на диск, который транзакция не откатывает, поэтому сохраняются до неё,
 * а при неудаче удаляются. Ошибки не бросает: причина уже в логе, форме нужен только её код
 */
export type PlacedOrder =
  | { ok: true; orderId: number }
  | { ok: false; reason: "product_taken" | "save_failed" };

export async function placeOrder(payload: Payload, request: OrderRequest): Promise<PlacedOrder> {
  const { subject, ...client } = request;
  const savedFiles: number[] = [];
  const saveFile = async (file: File) => {
    const { id } = await payload.create({
      collection: "order-files",
      data: {},
      file: {
        data: Buffer.from(await file.arrayBuffer()),
        mimetype: file.type,
        name: file.name || "image",
        size: file.size,
      },
    });
    savedFiles.push(id);
    return id;
  };
  const saveFiles = async (files: File[]) => {
    const ids: number[] = [];
    for (const file of files) ids.push(await saveFile(file));
    return ids;
  };

  let req: PayloadRequest | undefined;
  try {
    const custom = subject.kind === "custom" && {
      phoneModel: subject.phoneModel,
      design: subject.design,
      preview: subject.preview && (await saveFile(subject.preview)),
      sources: await saveFiles(subject.sources),
      references: await saveFiles(subject.references),
    };

    req = await createLocalReq({}, payload);
    await initTransaction(req);

    const ready = subject.kind === "ready" && (await reserveProduct(req, subject.productId));
    const details = custom || ready;
    if (!details) {
      await killTransaction(req);
      return { ok: false, reason: "product_taken" };
    }

    const order = await payload.create({
      collection: "orders",
      data: {
        ...client,
        ...details,
        status: "new",
        consentAt: new Date().toISOString(),
        consentVersion: CONSENT_VERSION,
      },
      req,
    });
    await commitTransaction(req);
    return { ok: true, orderId: order.id };
  } catch (error) {
    payload.logger.error({ err: error }, "Не удалось сохранить заказ");
    if (req) await killTransaction(req);
    // Заказа нет — его файлы иначе висели бы в «Файлах заказов» без хозяина
    for (const id of savedFiles) {
      await payload.delete({ collection: "order-files", id }).catch((deleteError: unknown) => {
        payload.logger.error({ err: deleteError }, `Не удалось удалить файл заказа ${id}`);
      });
    }
    return { ok: false, reason: "save_failed" };
  }
}

/**
 * Бронирует чехол для заказа. Условный UPDATE держит строку до конца транзакции: второй покупатель ждёт
 * и видит уже забронированный чехол. undefined — чехол скрыт, занят или его нет
 */
async function reserveProduct(req: PayloadRequest, id: number) {
  const { docs } = await req.payload.find({
    collection: "products",
    where: { and: [{ id: { equals: id } }, { visible: { equals: true } }] },
    limit: 1,
    depth: 0,
    req,
  });
  if (!docs[0] || !(await switchProductStatus(req, id, "available", "reserved"))) return undefined;
  return { product: id, phoneModel: docs[0].phoneModel };
}

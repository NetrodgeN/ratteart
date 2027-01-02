import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
  type PayloadRequest,
} from "payload";
import { CONSENT_VERSION } from "./consentVersion";
import { enqueue } from "./telegramOutbox";
import { orderMessage } from "./telegram";
import type { OrderRequest } from "./orderRequest";
import { reserveShopProduct } from "./productStatus";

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

    const ready =
      subject.kind === "ready" ? await reserveShopProduct(req, subject.productId) : undefined;
    const details =
      custom
      || (subject.kind === "ready"
        && ready && { product: subject.productId, phoneModel: ready.phone_model });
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
    await enqueue(req, order.id, orderMessage(order, ready));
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

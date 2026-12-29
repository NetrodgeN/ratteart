/** Сохранение заказа в Payload. К базе обращаемся только после проверки заявки. */
import config from "@payload-config";
import { getPayload } from "payload";
import { CONSENT_VERSION } from "../consentVersion";
import type { OrderStorage } from "./orderStorage";

const fileData = async (file: File) => ({
  data: Buffer.from(await file.arrayBuffer()),
  mimetype: file.type,
  name: file.name || "image",
  size: file.size,
});

export const payloadOrderStorage: OrderStorage = {
  async save({ productId, phoneModel, preview, sources, references, ...fields }) {
    const payload = await getPayload({ config });

    // Покупка готового чехла: он должен быть на витрине и ещё не продан
    let product: { id: number; phoneModel: string } | undefined;
    if (productId !== undefined) {
      const { docs } = await payload.find({
        collection: "products",
        where: { and: [{ id: { equals: productId } }, { visible: { equals: true } }] },
        limit: 1,
        depth: 0,
      });
      if (docs[0]?.status !== "available") return { status: "product_taken" };
      product = docs[0];
    }

    let orderId: number | undefined;
    // Файлы, уже сохранённые для этой заявки: если заказ так и не создан, они никому не нужны
    const savedFiles: number[] = [];
    const saveFile = async (file: File) => {
      const doc = await payload.create({
        collection: "order-files",
        data: {},
        file: await fileData(file),
      });
      savedFiles.push(doc.id);
      return doc;
    };
    try {
      const previewDoc = preview ? await saveFile(preview) : undefined;
      const sourceDocs = [];
      for (const source of sources) sourceDocs.push(await saveFile(source));
      const referenceDocs = [];
      for (const reference of references) {
        referenceDocs.push(await saveFile(reference));
      }

      const order = await payload.create({
        collection: "orders",
        data: {
          status: "new",
          ...fields,
          phoneModel: product?.phoneModel ?? phoneModel,
          product: product?.id,
          preview: previewDoc?.id,
          sources: sourceDocs.map((doc) => doc.id),
          references: referenceDocs.map((doc) => doc.id),
          consentAt: new Date().toISOString(),
          consentVersion: CONSENT_VERSION,
        },
      });
      orderId = order.id;
      // Чехол один — бронируем, чтобы его не купил кто-то ещё. Художник потом ставит «Продан» или возвращает «В наличии»
      if (product) {
        await payload.update({
          collection: "products",
          id: product.id,
          data: { status: "reserved" },
        });
      }
    } catch (error) {
      payload.logger.error({ err: error }, "Не удалось сохранить заказ");
      // Заказа нет — убираем его файлы, иначе они висят в «Файлах заказов» без хозяина.
      // Если заказ создан (упала только бронь чехла), файлы его: не трогаем
      if (orderId === undefined) {
        for (const id of savedFiles) {
          await payload.delete({ collection: "order-files", id }).catch((deleteError: unknown) => {
            payload.logger.error({ err: deleteError }, `Не удалось удалить файл заказа ${id}`);
          });
        }
      }
      return { status: "save_failed" };
    }
    return { status: "created", orderId };
  },
};

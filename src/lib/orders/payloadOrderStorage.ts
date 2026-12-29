/** Сохранение заказа в Payload. К базе обращаемся только после проверки заявки. */
import config from "@payload-config";
import { getPayload } from "payload";
import { CONSENT_VERSION } from "../consentVersion";
import { ProductTakenError } from "../productStatus";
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
        // Хук Orders бронирует чехол и берёт модель телефона из той же строки.
        context: { shopPurchase: productId !== undefined },
        data: {
          status: "new",
          ...fields,
          phoneModel,
          product: productId,
          preview: previewDoc?.id,
          sources: sourceDocs.map((doc) => doc.id),
          references: referenceDocs.map((doc) => doc.id),
          consentAt: new Date().toISOString(),
          consentVersion: CONSENT_VERSION,
        },
      });
      return { status: "created", orderId: order.id };
    } catch (error) {
      // Файлы записаны до транзакции заказа, поэтому их удаляем и при отказе в брони.
      for (const id of savedFiles) {
        await payload.delete({ collection: "order-files", id }).catch((deleteError: unknown) => {
          payload.logger.error({ err: deleteError }, `Не удалось удалить файл заказа ${id}`);
        });
      }
      if (error instanceof ProductTakenError) return { status: "product_taken" };
      payload.logger.error({ err: error }, "Не удалось сохранить заказ");
      return { status: "save_failed" };
    }
  },
};

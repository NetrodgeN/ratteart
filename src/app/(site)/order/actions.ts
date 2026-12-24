"use server";

import config from "@payload-config";
import { headers } from "next/headers";
import { getPayload } from "payload";
import { orderLevels } from "@/collections/Orders";
import type { OrderErrorReason } from "@/lib/analytics";
import { CONSENT_VERSION } from "@/lib/consentVersion";
import {
  firstInvalidField,
  type OrderField,
  parseTelegram,
  validateOrder,
} from "@/lib/orderValidation";
import { rateLimit } from "@/lib/rateLimit";

export type OrderState =
  | { status: "idle" }
  // orderId нет только в ответе боту, попавшему в ловушку
  | { status: "success"; orderId?: number }
  // field — ошибка относится к этому полю, форма показывает её под ним; reason — код для цели order_error
  | { status: "error"; message: string; reason: OrderErrorReason; field?: OrderField };

const MAX_SOURCES = 10;
const MAX_FILE_SIZE = 6 * 1024 * 1024;
const MAX_REFERENCES = 3;
const REFERENCE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const text = (formData: FormData, name: string, max: number) => {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

const isImage = (value: FormDataEntryValue | null): value is File =>
  value instanceof File
  && value.size > 0
  && value.size <= MAX_FILE_SIZE
  && value.type.startsWith("image/");

const fileData = async (file: File) => ({
  data: Buffer.from(await file.arrayBuffer()),
  mimetype: file.type,
  name: file.name || "image",
  size: file.size,
});

/** Отправка формы заказа. Публичная — вызывается без входа, поэтому всё проверяем здесь */
export async function submitOrder(_prev: OrderState, formData: FormData): Promise<OrderState> {
  // Ловушка для ботов: настоящий посетитель это поле не видит. Боту отвечаем «успехом», ничего не сохраняя
  if (text(formData, "website", 200)) return { status: "success" };

  // IP приходит от прокси (Traefik из Coolify ставит X-Real-IP). В разработке и тестах лимит выключен
  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-real-ip") ?? "unknown";
  if (process.env.NODE_ENV === "production" && !rateLimit(`order:${ip}`, 5, 10 * 60 * 1000)) {
    return {
      status: "error",
      reason: "rate_limit",
      message: "Слишком много заявок подряд. Попробуй через 10 минут.",
    };
  }

  const name = text(formData, "name", 100);
  const email = text(formData, "email", 200);
  const idea = text(formData, "idea", 3000);
  // Те же правила, что в форме: экшен можно вызвать и в обход неё
  const fieldErrors = validateOrder(formData);
  const invalid = firstInvalidField(fieldErrors);
  if (invalid) {
    const message = fieldErrors[invalid] ?? "";
    return { status: "error", field: invalid, reason: `field_${invalid}`, message };
  }
  const telegram = parseTelegram(text(formData, "telegram", 100));
  const levelValue = text(formData, "level", 20);
  const level = orderLevels.some((item) => item.value === levelValue)
    ? (levelValue as "easy" | "medium" | "hard")
    : undefined;

  let design: Record<string, unknown> | undefined;
  const rawDesign = text(formData, "design", 100_000);
  if (rawDesign) {
    try {
      const parsed: unknown = JSON.parse(rawDesign);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
        throw new Error("not an object");
      design = parsed as Record<string, unknown>;
    } catch {
      return {
        status: "error",
        reason: "design",
        message:
          "Не получилось прочитать макет из конструктора. Убери его из заказа и попробуй снова.",
      };
    }
  }

  const productId = text(formData, "product", 20);

  // Референсы проверяем до создания документов: неподходящий файл отклоняет заявку целиком, а не теряется молча.
  // К покупке готового чехла референсы не прикладываются
  const references = productId
    ? []
    : formData
        .getAll("references")
        .filter((value) => !(value instanceof File && value.size === 0 && !value.name));
  if (references.length > MAX_REFERENCES) {
    return {
      status: "error",
      reason: "references",
      message: `К заявке можно приложить не больше ${MAX_REFERENCES} изображений.`,
    };
  }
  const referenceFiles: File[] = [];
  for (const reference of references) {
    if (
      !(reference instanceof File)
      || reference.size === 0
      || !REFERENCE_TYPES.includes(reference.type)
    ) {
      return {
        status: "error",
        reason: "references",
        message: "Референсы: подойдут только JPG, PNG или WEBP.",
      };
    }
    if (reference.size > MAX_FILE_SIZE) {
      return {
        status: "error",
        reason: "references",
        message: "Референсы: одно из изображений слишком большое.",
      };
    }
    referenceFiles.push(reference);
  }

  const payload = await getPayload({ config });

  // Покупка готового чехла: он должен быть на витрине и ещё не продан
  let product: { id: number; phoneModel: string } | undefined;
  if (productId) {
    const { docs } = /^\d+$/.test(productId)
      ? await payload.find({
          collection: "products",
          where: { and: [{ id: { equals: Number(productId) } }, { visible: { equals: true } }] },
          limit: 1,
          depth: 0,
        })
      : { docs: [] };
    if (docs[0]?.status !== "available") {
      return {
        status: "error",
        reason: "product_taken",
        message:
          "Этот чехол уже забронировали или купили. Загляни в готовые чехлы — там есть другие!",
      };
    }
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
    const preview = formData.get("preview");
    const previewDoc = isImage(preview) ? await saveFile(preview) : undefined;

    const sourceDocs = [];
    for (const source of formData.getAll("sources").slice(0, MAX_SOURCES)) {
      if (!isImage(source)) continue;
      sourceDocs.push(await saveFile(source));
    }

    const referenceDocs = [];
    for (const reference of referenceFiles) {
      referenceDocs.push(await saveFile(reference));
    }

    const order = await payload.create({
      collection: "orders",
      data: {
        status: "new",
        name,
        email,
        telegram: telegram || undefined,
        idea,
        level,
        phoneModel: product?.phoneModel ?? (text(formData, "phoneModel", 100) || undefined),
        product: product?.id,
        design,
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
    return {
      status: "error",
      reason: "save_failed",
      message: "Не получилось отправить заявку. Попробуй ещё раз чуть позже.",
    };
  }

  return { status: "success", orderId };
}

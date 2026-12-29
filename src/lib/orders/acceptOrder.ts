/** Приём публичной заявки. Проверяем и запросы, отправленные в обход формы. */
import { orderLevels } from "./orderLevels";
import type { OrderStorage } from "./orderStorage";
import {
  firstInvalidField,
  type OrderErrorReason,
  type OrderField,
  parseTelegram,
  validateOrder,
} from "@/lib/orderValidation";

export type OrderResult =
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

type OrderDependencies = {
  storage: OrderStorage;
  allowSubmission: () => boolean;
};

const productTaken = {
  status: "error",
  reason: "product_taken",
  message: "Этот чехол уже забронировали или купили. Загляни в готовые чехлы — там есть другие!",
} as const;

export async function acceptOrder(
  formData: FormData,
  { storage, allowSubmission }: OrderDependencies,
): Promise<OrderResult> {
  // Ловушка для ботов: настоящий посетитель это поле не видит. Боту отвечаем «успехом», ничего не сохраняя
  if (text(formData, "website", 200)) return { status: "success" };

  if (!allowSubmission()) {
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
  const level = orderLevels.find((item) => item.value === levelValue)?.value;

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

  if (productId && !/^\d+$/.test(productId)) return productTaken;
  const preview = formData.get("preview");
  const result = await storage.save({
    name,
    email,
    idea,
    telegram: telegram || undefined,
    level,
    design,
    productId: productId ? Number(productId) : undefined,
    phoneModel: text(formData, "phoneModel", 100) || undefined,
    preview: isImage(preview) ? preview : undefined,
    sources: formData.getAll("sources").slice(0, MAX_SOURCES).filter(isImage),
    references: referenceFiles,
  });
  switch (result.status) {
    case "created":
      return { status: "success", orderId: result.orderId };
    case "product_taken":
      return productTaken;
    case "save_failed":
      return {
        status: "error",
        reason: "save_failed",
        message: "Не получилось отправить заявку. Попробуй ещё раз чуть позже.",
      };
  }
}

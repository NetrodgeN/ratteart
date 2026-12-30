import type { Order } from "@/payload-types";
import {
  firstInvalidField,
  type OrderErrorReason,
  type OrderField,
  parseTelegram,
  validateOrder,
} from "./orderValidation";

/**
 * Разбор заявки: недоверенный FormData → проверенный OrderRequest или ошибка для формы.
 * Экшен публичный, его можно вызвать в обход формы, поэтому все правила и лимиты проверяются здесь.
 * Без базы и Next: тестируется обычными юнит-тестами
 */

export type OrderLevel = NonNullable<Order["level"]>;

/** Готовый чехол с витрины. Модель телефона известна по нему, а макет и референсы к покупке не прикладываются */
type ReadyCase = { kind: "ready"; productId: number };

/** Свой дизайн: макет из конструктора и референсы — по желанию */
type CustomCase = {
  kind: "custom";
  phoneModel: string;
  design?: Record<string, unknown>;
  preview?: File;
  sources: File[];
  references: File[];
};

export type OrderRequest = {
  name: string;
  email: string;
  telegram: string;
  idea: string;
  level?: OrderLevel;
  subject: ReadyCase | CustomCase;
};

/** field — ошибка относится к этому полю, форма показывает её под ним; reason — код для цели order_error */
export type OrderError = { message: string; reason: OrderErrorReason; field?: OrderField };

type Parsed<T> = { ok: true; value: T } | { ok: false; error: OrderError };

export const PRODUCT_TAKEN: OrderError = {
  reason: "product_taken",
  message: "Этот чехол уже забронировали или купили. Загляни в готовые чехлы — там есть другие!",
};

export const MAX_SOURCES = 10;
export const MAX_FILE_SIZE = 6 * 1024 * 1024;
export const MAX_REFERENCES = 3;
/** Предел integer в PostgreSQL: такой тип у products.id */
const MAX_PRODUCT_ID = 2_147_483_647;
const REFERENCE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Запись, а не массив: новый уровень в коллекции Orders без строки здесь — ошибка типов */
const LEVELS: Record<OrderLevel, true> = { easy: true, medium: true, hard: true };
const isLevel = (value: string): value is OrderLevel => Object.keys(LEVELS).includes(value);

/** Текстовое поле без пробелов по краям, обрезанное до max; файл вместо текста — пустая строка */
export const formText = (formData: FormData, name: string, max: number) => {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

const isImage = (value: FormDataEntryValue | null): value is File =>
  value instanceof File
  && value.size > 0
  && value.size <= MAX_FILE_SIZE
  && value.type.startsWith("image/");

const fail = (reason: OrderErrorReason, message: string) =>
  ({ ok: false, error: { reason, message } }) as const;

function parseDesign(formData: FormData): Parsed<Record<string, unknown> | undefined> {
  const raw = formText(formData, "design", 100_000);
  if (!raw) return { ok: true, value: undefined };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed))
      return { ok: true, value: parsed as Record<string, unknown> };
  } catch {
    // Не JSON — та же ошибка, что и для JSON не той формы
  }
  return fail(
    "design",
    "Не получилось прочитать макет из конструктора. Убери его из заказа и попробуй снова.",
  );
}

/** Неподходящий референс отклоняет заявку целиком, а не теряется молча */
function parseReferences(formData: FormData): Parsed<File[]> {
  // Пустое поле выбора файлов браузер отправляет как файл без имени и содержимого
  const entries = formData
    .getAll("references")
    .filter((value) => !(value instanceof File && value.size === 0 && !value.name));
  if (entries.length > MAX_REFERENCES)
    return fail("references", `К заявке можно приложить не больше ${MAX_REFERENCES} изображений.`);
  const files: File[] = [];
  for (const entry of entries) {
    if (!(entry instanceof File) || entry.size === 0 || !REFERENCE_TYPES.includes(entry.type))
      return fail("references", "Референсы: подойдут только JPG, PNG или WEBP.");
    if (entry.size > MAX_FILE_SIZE)
      return fail("references", "Референсы: одно из изображений слишком большое.");
    files.push(entry);
  }
  return { ok: true, value: files };
}

function parseSubject(formData: FormData): Parsed<OrderRequest["subject"]> {
  const productId = formText(formData, "product", 20);
  if (productId) {
    // Число больше integer база не примет. Такого чехла нет, как и у любой неверной ссылки
    if (!/^\d+$/.test(productId) || Number(productId) > MAX_PRODUCT_ID)
      return { ok: false, error: PRODUCT_TAKEN };
    return { ok: true, value: { kind: "ready", productId: Number(productId) } };
  }

  const design = parseDesign(formData);
  if (!design.ok) return design;
  const references = parseReferences(formData);
  if (!references.ok) return references;
  const preview = formData.get("preview");
  return {
    ok: true,
    value: {
      kind: "custom",
      phoneModel: formText(formData, "phoneModel", 100),
      design: design.value,
      preview: isImage(preview) ? preview : undefined,
      sources: formData.getAll("sources").slice(0, MAX_SOURCES).filter(isImage),
      references: references.value,
    },
  };
}

export function parseOrderRequest(formData: FormData): Parsed<OrderRequest> {
  // Те же правила, что в форме
  const fieldErrors = validateOrder(formData);
  const field = firstInvalidField(fieldErrors);
  if (field) {
    const message = fieldErrors[field] ?? "";
    return { ok: false, error: { field, reason: `field_${field}`, message } };
  }

  const subject = parseSubject(formData);
  if (!subject.ok) return subject;

  const level = formText(formData, "level", 20);
  return {
    ok: true,
    value: {
      name: formText(formData, "name", 100),
      email: formText(formData, "email", 200),
      // Ник уже проверен в validateOrder, здесь он только приводится к виду без @ и ссылки
      telegram: parseTelegram(formText(formData, "telegram", 100)) ?? "",
      idea: formText(formData, "idea", 3000),
      level: isLevel(level) ? level : undefined,
      subject: subject.value,
    },
  };
}

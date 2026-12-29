import { expect, it, vi } from "vitest";
import { acceptOrder } from "./acceptOrder";
import type { OrderStorage, ValidatedOrder } from "./orderStorage";

function setup() {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    name: "E2E Аня ",
    email: "anya@example.com",
    telegram: "https://t.me/anya_cases",
    phoneModel: "iPhone 16",
    idea: " Котик ",
    policy: "on",
    consent: "on",
  }))
    form.set(key, value);
  const orders: ValidatedOrder[] = [];
  const storage: OrderStorage = {
    async save(order) {
      return { status: "created", orderId: orders.push(order) };
    },
  };
  return { form, orders, deps: { storage, allowSubmission: vi.fn(() => true) } };
}

const image = () => new File(["x"], "image.png", { type: "image/png" });

it("ловушка отвечает успехом без номера и не расходует лимит", async () => {
  const { form, orders, deps } = setup();
  form.set("website", "spam");
  expect(await acceptOrder(form, deps)).toEqual({ status: "success" });
  expect(deps.allowSubmission).not.toHaveBeenCalled();
  expect(orders).toHaveLength(0);
});

it("лимит проверяется до полей заявки", async () => {
  const { form, orders, deps } = setup();
  form.delete("name");
  deps.allowSubmission.mockReturnValue(false);
  expect(await acceptOrder(form, deps)).toMatchObject({ status: "error", reason: "rate_limit" });
  expect(orders).toHaveLength(0);
});

it("возвращает первую ошибку поля и код для аналитики", async () => {
  const { form, orders, deps } = setup();
  form.delete("consent");
  form.delete("policy");
  expect(await acceptOrder(form, deps)).toMatchObject({
    status: "error",
    reason: "field_policy",
    field: "policy",
    message: expect.any(String),
  });
  expect(orders).toHaveLength(0);
});

it("сохраняет макет, превью, исходники и референсы раздельно", async () => {
  const { form, orders, deps } = setup();
  form.set("design", '{"color":"blue"}');
  form.set("level", "medium");
  const preview = image();
  form.set("preview", preview);
  form.append("sources", "invalid");
  const sources = Array.from({ length: 10 }, image);
  for (const source of sources) form.append("sources", source);
  const references = Array.from({ length: 3 }, image);
  for (const file of references) form.append("references", file);
  expect(await acceptOrder(form, deps)).toEqual({ status: "success", orderId: 1 });
  expect(orders).toHaveLength(1);
  expect(orders[0]).toMatchObject({
    name: "E2E Аня",
    telegram: "anya_cases",
    idea: "Котик",
    level: "medium",
    phoneModel: "iPhone 16",
    design: { color: "blue" },
  });
  expect(orders[0].preview).toBe(preview);
  expect(orders[0].sources).toHaveLength(9);
  expect(orders[0].sources[8]).toBe(sources[8]);
  expect(orders[0].references).toHaveLength(3);
  expect(orders[0].references[2]).toBe(references[2]);
});

it.each(["{", "null", "[]", "1"])("отклоняет повреждённый макет %s", async (design) => {
  const { form, orders, deps } = setup();
  form.set("design", design);
  expect(await acceptOrder(form, deps)).toMatchObject({ status: "error", reason: "design" });
  expect(orders).toHaveLength(0);
});

it.each([
  ["лишний файл", [image(), image(), image(), image()]],
  ["неверный тип", [image(), new File(["x"], "x.gif", { type: "image/gif" })]],
  ["пустой файл", [new File([], "x.png", { type: "image/png" })]],
  [
    "слишком большой файл",
    [new File([new Uint8Array(6 * 1024 * 1024 + 1)], "x.png", { type: "image/png" })],
  ],
] as const)("отклоняет заявку целиком, если среди референсов есть %s", async (_, files) => {
  const { form, orders, deps } = setup();
  for (const file of files) form.append("references", file);
  expect(await acceptOrder(form, deps)).toMatchObject({ status: "error", reason: "references" });
  expect(orders).toHaveLength(0);
});

it("покупка готового чехла не требует модели и игнорирует референсы", async () => {
  const { form, orders, deps } = setup();
  form.delete("phoneModel");
  form.set("product", "42");
  form.set("references", "invalid");
  expect(await acceptOrder(form, deps)).toEqual({ status: "success", orderId: 1 });
  expect(orders[0]).toMatchObject({ productId: 42, references: [] });
});

it("некорректный номер чехла не превращает покупку в заказ своего дизайна", async () => {
  const { form, orders, deps } = setup();
  form.set("product", "42x");
  expect(await acceptOrder(form, deps)).toMatchObject({ status: "error", reason: "product_taken" });
  expect(orders).toHaveLength(0);
});

it.each(["product_taken", "save_failed"] as const)(
  "передаёт форме причину отказа хранилища %s",
  async (status) => {
    const { form, deps } = setup();
    form.set("product", "42");
    deps.storage.save = async () => ({ status });
    expect(await acceptOrder(form, deps)).toMatchObject({
      status: "error",
      reason: status,
      message: expect.any(String),
    });
  },
);

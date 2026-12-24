import { describe, expect, test } from "vitest";
import { closedAtFor, isDueForDeletion } from "./orderRetention";

const now = new Date("2027-03-10T12:00:00.000Z");
const earlier = "2027-01-05T09:00:00.000Z";

describe("дата закрытия заказа", () => {
  test.each(["shipped", "cancelled"])("появляется при переходе в «%s»", (status) => {
    expect(closedAtFor(status, null, now)).toBe("2027-03-10T12:00:00.000Z");
  });

  test("переход между закрытыми статусами её не меняет", () => {
    expect(closedAtFor("cancelled", earlier, now)).toBe(earlier);
  });

  test.each(["new", "discussion", "sketch", "painting", "ready"])(
    "очищается при выходе из закрытых в «%s»",
    (status) => {
      expect(closedAtFor(status, earlier, now)).toBeNull();
    },
  );
});

describe("«пора удалить»", () => {
  const at = (iso: string) => new Date(iso);
  const createdAt = "2025-01-01T00:00:00.000Z";

  test.each(["shipped", "cancelled"])("«%s»: только старше года с закрытия", (status) => {
    const order = { status, createdAt, closedAt: "2026-03-10T12:00:00.000Z" };
    expect(isDueForDeletion(order, at("2027-03-10T12:00:00.000Z"))).toBe(false);
    expect(isDueForDeletion(order, at("2027-03-10T12:00:00.001Z"))).toBe(true);
  });

  test("«Новый»: только старше года с отправки", () => {
    const order = { status: "new", createdAt: "2026-03-10T12:00:00.000Z" };
    expect(isDueForDeletion(order, at("2027-03-10T12:00:00.000Z"))).toBe(false);
    expect(isDueForDeletion(order, at("2027-03-10T12:00:00.001Z"))).toBe(true);
  });

  test("год — календарный: с 29 февраля он истекает после 1 марта", () => {
    const order = { status: "shipped", createdAt, closedAt: "2028-02-29T12:00:00.000Z" };
    expect(isDueForDeletion(order, at("2029-03-01T11:00:00.000Z"))).toBe(false);
    expect(isDueForDeletion(order, at("2029-03-01T13:00:00.000Z"))).toBe(true);
  });

  test.each(["discussion", "sketch", "painting", "ready"])("«%s» — никогда", (status) => {
    expect(isDueForDeletion({ status, createdAt }, now)).toBe(false);
  });

  test("закрытый без даты закрытия не помечается", () => {
    expect(isDueForDeletion({ status: "shipped", createdAt, closedAt: null }, now)).toBe(false);
  });
});

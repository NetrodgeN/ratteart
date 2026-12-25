import { describe, expect, it } from "vitest";
import { newOrderNumber } from "./orderNumber";

const free = async () => false;

describe("newOrderNumber", () => {
  it("номера шестизначные и не идут подряд", async () => {
    const ids = await Promise.all(Array.from({ length: 200 }, () => newOrderNumber(free)));
    for (const id of ids) expect(String(id)).toMatch(/^[1-9]\d{5}$/);
    const sequential = ids.filter((id, index) => index > 0 && id === ids[index - 1] + 1);
    expect(sequential.length).toBeLessThan(5);
  });

  it("занятый номер не выдаёт, берёт следующий свободный", async () => {
    const candidates = [111_111, 222_222, 333_333];
    const taken = new Set([111_111, 222_222]);
    const id = await newOrderNumber(
      async (value) => taken.has(value),
      () => candidates.shift()!,
    );
    expect(id).toBe(333_333);
  });

  it("свободного номера нет — ошибка, а не вечный перебор", async () => {
    await expect(newOrderNumber(async () => true)).rejects.toThrow("свободный номер");
  });
});

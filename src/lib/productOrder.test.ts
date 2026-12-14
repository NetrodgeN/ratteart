import { describe, expect, it } from "vitest";
import { byShopStatus } from "./productOrder";

describe("byShopStatus", () => {
  it("в наличии → забронированные → проданные, внутри статуса порядок из админки", () => {
    const products = [
      { id: "1", status: "sold" as const },
      { id: "2", status: "reserved" as const },
      { id: "3", status: "available" as const },
      { id: "4", status: "sold" as const },
      { id: "5", status: "available" as const },
      { id: "6", status: "reserved" as const },
    ];
    expect(byShopStatus(products).map((p) => p.id)).toEqual(["3", "5", "2", "6", "1", "4"]);
  });

  it("не меняет исходный массив", () => {
    const products = [
      { id: "1", status: "sold" as const },
      { id: "2", status: "available" as const },
    ];
    byShopStatus(products);
    expect(products.map((p) => p.id)).toEqual(["1", "2"]);
  });
});

import { describe, expect, it } from "vitest";
import serializeJsonLd from "./jsonLd";

describe("serializeJsonLd", () => {
  it("не даёт тексту закрыть тег script, а данные остаются теми же", () => {
    const data = { name: "</script><script>alert(1)</script>" };

    const json = serializeJsonLd(data);

    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toEqual(data);
  });
});

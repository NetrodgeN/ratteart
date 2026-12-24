import { expect, test } from "vitest";
import { formatLegalDate } from "./formatLegalDate";

test("дата редакции словами, без сдвига по часовому поясу", () => {
  expect(formatLegalDate("2026-12-24")).toBe("24 декабря 2026 года");
  expect(formatLegalDate("2027-01-01")).toBe("1 января 2027 года");
});

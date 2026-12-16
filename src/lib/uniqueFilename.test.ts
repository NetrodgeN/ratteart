import { describe, expect, it } from "vitest";
import { MAX_FILENAME_BYTES, uniqueFilename } from "./uniqueFilename";

const ID = "123e4567-e89b-12d3-a456-426614174000";
const bytes = (text: string) => new TextEncoder().encode(text).length;

describe("uniqueFilename", () => {
  it("вставляет UUID между именем и расширением", () => {
    expect(uniqueFilename("reference.png", ID)).toBe(`reference-${ID}.png`);
  });

  it("без расширения — UUID в конце", () => {
    expect(uniqueFilename("reference", ID)).toBe(`reference-${ID}`);
  });

  it("пустая основа и скрытый файл — «file» или имя целиком", () => {
    expect(uniqueFilename("", ID)).toBe(`file-${ID}`);
    expect(uniqueFilename(".png", ID)).toBe(`.png-${ID}`);
  });

  it("без id — каждый раз новое имя", () => {
    expect(uniqueFilename("a.png")).not.toBe(uniqueFilename("a.png"));
  });

  it("длинное имя обрезается до 255 байт, UUID и расширение целы", () => {
    const result = uniqueFilename(`${"a".repeat(250)}.png`, ID);
    expect(bytes(result)).toBe(MAX_FILENAME_BYTES);
    expect(result.endsWith(`-${ID}.png`)).toBe(true);
  });

  it("имя ровно под предел не обрезается", () => {
    const base = "a".repeat(MAX_FILENAME_BYTES - bytes(`-${ID}.png`));
    expect(uniqueFilename(`${base}.png`, ID)).toBe(`${base}-${ID}.png`);
  });

  it("многобайтовые символы не разрываются", () => {
    const result = uniqueFilename(`${"я".repeat(200)}.jpg`, ID);
    expect(bytes(result)).toBeLessThanOrEqual(MAX_FILENAME_BYTES);
    expect(bytes(result)).toBeGreaterThan(MAX_FILENAME_BYTES - 2);
    expect(result).toMatch(new RegExp(`^я+-${ID}\\.jpg$`));
  });

  it("слишком длинное «расширение» считается частью имени", () => {
    const result = uniqueFilename(`photo.${"b".repeat(300)}`, ID);
    expect(bytes(result)).toBe(MAX_FILENAME_BYTES);
    expect(result.endsWith(`-${ID}`)).toBe(true);
  });

  it("расширение на пределе остаётся расширением", () => {
    expect(uniqueFilename("a.abcdefghi", ID)).toBe(`a-${ID}.abcdefghi`);
    expect(uniqueFilename("a.abcdefghij", ID)).toBe(`a.abcdefghij-${ID}`);
  });
});

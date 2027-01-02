import sharp from "sharp";
import { expect, test } from "vitest";
import { makeUpright } from "./uprightPhoto";

/** Фото 40×20 с пометкой EXIF о повороте */
async function photo(format: "jpeg" | "webp" | "png", orientation?: number) {
  const image = sharp({ create: { width: 40, height: 20, channels: 3, background: "#f0a" } });
  if (orientation) image.withMetadata({ orientation });
  const data = await image.toFormat(format).toBuffer();
  return { data, size: data.length };
}

test.each(["jpeg", "webp", "png"] as const)(
  "%s с поворотом становится вертикальным",
  async (format) => {
    const file = await photo(format, 6);
    await makeUpright(file);
    const after = await sharp(file.data).metadata();
    expect([after.format, after.width, after.height]).toEqual([format, 20, 40]);
    expect(after.orientation ?? 1).toBe(1);
    expect(file.size).toBe(file.data.length);
  },
);

test.each([undefined, 1])("фото без поворота (%s) не пережимается", async (orientation) => {
  const file = await photo("jpeg", orientation);
  const { data } = file;
  await makeUpright(file);
  expect(file.data).toBe(data);
});

test("анимация с поворотом остаётся как есть", async () => {
  const frames = await Promise.all(
    ["#f0a", "#0af"].map((background) =>
      sharp({ create: { width: 40, height: 20, channels: 3, background } })
        .png()
        .toBuffer(),
    ),
  );
  const data = await sharp(frames, { join: { animated: true } })
    .withMetadata({ orientation: 6 })
    .webp()
    .toBuffer();
  expect(await sharp(data).metadata()).toMatchObject({ pages: 2, orientation: 6 });
  const file = { data, size: data.length };
  await makeUpright(file);
  expect(file.data).toBe(data);
});

test("не картинка остаётся как есть", async () => {
  const data = Buffer.from("не картинка");
  const file = { data, size: data.length };
  await makeUpright(file);
  expect(file).toEqual({ data, size: data.length });
});

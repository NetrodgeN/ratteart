import { afterEach, describe, expect, it, vi } from "vitest";
import { compressImage, layerFromFile, loadImage } from "./caseDesign";

/* Картинки в настоящем браузере (Chromium и WebKit). Кодирование у браузеров разное,
   поэтому проверяем тип, размеры и предел 2 МБ, а не точные байты */

const phone = { width: 78, height: 163.4, radius: 11, frame: 3 };

/** Картинка-«фото»: плавный градиент с парой фигур, хорошо сжимается */
function photo(width: number, height: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#f9c6d3");
  gradient.addColorStop(1, "#6c8cd5");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#fff3";
  ctx.beginPath();
  ctx.arc(width / 3, height / 2, height / 4, 0, Math.PI * 2);
  ctx.fill();
  return toPng(canvas);
}

/** Случайный шум: почти не сжимается — так проверяем предел размера */
function noise(side: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const ctx = canvas.getContext("2d")!;
  const pixels = ctx.createImageData(side, side);
  const bytes = new Uint32Array(pixels.data.buffer);
  for (let i = 0; i < bytes.length; i++) bytes[i] = (Math.random() * 0xffffff) | 0xff000000;
  ctx.putImageData(pixels, 0, 0);
  return toPng(canvas);
}

const toPng = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/png"),
  );

/** Размеры картинки, как их увидит браузер */
async function sizeOf(blob: Blob) {
  const url = URL.createObjectURL(blob);
  try {
    const image = await loadImage(url);
    return { width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Браузер без кодировщика WebP, как Safari: на запрос WebP toBlob отдаёт PNG.
    WebKit из Playwright на Windows WebP кодирует, поэтому поведение Safari приходится имитировать */
function withoutWebpEncoder() {
  // Через дескриптор: настоящий toBlob вызываем ниже с тем же this, что у подменённого
  const original = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "toBlob")!
    .value as (this: HTMLCanvasElement, ...args: Parameters<HTMLCanvasElement["toBlob"]>) => void;
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (
    this: HTMLCanvasElement,
    callback,
    type,
    quality,
  ) {
    original.call(this, callback, type === "image/webp" ? "image/png" : type, quality);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("compressImage — референсы к заказу", () => {
  it("большое фото уменьшается до 2400 px по длинной стороне, пропорции сохраняются", async () => {
    expect(await sizeOf(await compressImage(await photo(3000, 1500)))).toEqual({
      width: 2400,
      height: 1200,
    });
  });

  it("маленькое фото не растягивается", async () => {
    expect(await sizeOf(await compressImage(await photo(800, 600)))).toEqual({
      width: 800,
      height: 600,
    });
  });

  it("фото сжимается в WebP", async () => {
    expect((await compressImage(await photo(1200, 900))).type).toBe("image/webp");
  });

  it("в браузере без WebP (Safari) — JPEG, а не тяжёлый PNG", async () => {
    withoutWebpEncoder();
    expect((await compressImage(await photo(1200, 900))).type).toBe("image/jpeg");
  });

  it("в браузере без WebP сжатое фото тоже укладывается в 2 МБ", async () => {
    withoutWebpEncoder();
    const blob = await compressImage(await photo(3000, 3000));
    expect(blob.size).toBeLessThanOrEqual(2 * 1024 * 1024);
  });

  it("сжатое фото укладывается в 2 МБ", async () => {
    const blob = await compressImage(await photo(3000, 3000));
    expect(blob.size).toBeLessThanOrEqual(2 * 1024 * 1024);
  });

  it("картинка, которая не ужимается до 2 МБ, отклоняется с понятной ошибкой", async () => {
    await expect(compressImage(await noise(2400))).rejects.toThrow(
      "После сжатия картинка больше 2 МБ",
    );
  });

  it("файл, который не картинка, отклоняется с понятной ошибкой", async () => {
    await expect(compressImage(new Blob(["не картинка"], { type: "image/png" }))).rejects.toThrow(
      "Не удалось прочитать картинку",
    );
  });
});

describe("layerFromFile — картинка в конструкторе", () => {
  it("загруженное фото ложится на чехол целиком, уменьшенное до 2400 px", async () => {
    const file = new File([await photo(3000, 1500)], "кот.png", { type: "image/png" });
    const layer = await layerFromFile(file, phone);
    expect(layer).toMatchObject({
      name: "кот.png",
      naturalWidth: 2400,
      naturalHeight: 1200,
      cx: 39,
      cy: 81.7,
      rotation: 0,
      flipX: false,
    });
    expect(layer.height).toBeCloseTo(163.4);
    expect(layer.width).toBeCloseTo(326.8);
  });

  it("картинка слоя открывается браузером с теми же размерами", async () => {
    const file = new File([await photo(1000, 2000)], "кот.png", { type: "image/png" });
    const layer = await layerFromFile(file, phone);
    expect(await sizeOf(await (await fetch(layer.src)).blob())).toEqual({
      width: 1000,
      height: 2000,
    });
  });

  it("картинка слоя хранится в WebP: макет занимает меньше места в браузере", async () => {
    const file = new File([await photo(1000, 1000)], "кот.png", { type: "image/png" });
    expect((await layerFromFile(file, phone)).src).toMatch(/^data:image\/webp;/);
  });

  it("у каждой загруженной картинки свой id", async () => {
    const file = new File([await photo(100, 100)], "кот.png", { type: "image/png" });
    const [a, b] = await Promise.all([layerFromFile(file, phone), layerFromFile(file, phone)]);
    expect(a.id).not.toBe(b.id);
  });
});

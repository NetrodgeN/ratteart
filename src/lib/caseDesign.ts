/* Модель макета чехла для конструктора. Все размеры — в миллиметрах, начало координат — левый верхний угол чехла. */

import { createBrowserStore } from "@/lib/browserStore";

export type PhoneSize = {
  /** Ширина и высота чехла */
  width: number;
  height: number;
  /** Скругление углов чехла */
  radius: number;
  /** Толщина рамки (бортика) по краю чехла; картинка начинается внутри неё */
  frame: number;
};

/** plateau — слот во всю ширину внутри рамки, как у iPhone 17 Pro */
export type CameraShape = "plateau" | "square" | "pill" | "bar" | "circle";

export type Camera = {
  shape: CameraShape;
  /** Левый верхний угол выреза */
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
};

/** Картинка на чехле. cx/cy — центр, rotation — градусы по часовой */
export type Layer = {
  id: string;
  name: string;
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
  rotation: number;
  flipX: boolean;
};

/** Круглый вырез под вспышку: центр и диаметр */
export type Flash = {
  cx: number;
  cy: number;
  diameter: number;
};

export type CaseDesign = {
  phone: PhoneSize;
  camera: Camera;
  layers: Layer[];
  /** Нет поля — вспышки нет (так же читаются макеты, сохранённые до её появления) */
  flash?: Flash;
};

export type PhonePreset = {
  id: string;
  label: string;
  size: PhoneSize;
  /** Форма выреза, которая ставится при выборе модели; без неё сохраняется текущая */
  camera?: CameraShape;
};

/** Пресет айфона по габаритам корпуса; скругление углов чехла — 11 мм */
const iphone = (
  id: string,
  label: string,
  height: number,
  width: number,
  camera?: CameraShape,
): PhonePreset => ({
  id,
  label,
  size: { width, height, radius: 11, frame: 3 },
  camera,
});

/** Первый пресет открывается в конструкторе по умолчанию */
export const phonePresets: PhonePreset[] = [iphone("iphone", "iPhone", 163.4, 78, "square")];

export const cameraShapes: { shape: CameraShape; label: string }[] = [
  { shape: "plateau", label: "Плато во всю ширину" },
  { shape: "square", label: "Квадратный блок" },
  { shape: "pill", label: "Вертикальная полоса" },
  { shape: "bar", label: "Горизонтальная полоса" },
  { shape: "circle", label: "Круглый блок" },
];

/** Бортик вокруг вырезов под камеру и вспышку, мм */
export const CUTOUT_RIM = 1.2;

/** Рамка чехла не тоньше 3 мм для всех размеров телефона */
export const FRAME_LIMITS = { min: 3, max: 8 };

/** Толщина рамки не меньше минимума — в том числе у макетов, сохранённых раньше (без поля или с тонкой рамкой) */
export const frameOf = (phone: PhoneSize) =>
  Math.max(phone.frame ?? FRAME_LIMITS.min, FRAME_LIMITS.min);

const round = (value: number) => Math.round(value * 10) / 10;

/** Вырез заданной формы, пропорциональный ширине телефона */
export function cameraPreset(shape: CameraShape, phone: PhoneSize): Camera {
  const w = phone.width;
  switch (shape) {
    case "plateau": {
      // Прилегает к рамке сверху и с боков, углы повторяют внутреннее скругление рамки
      const frame = frameOf(phone);
      return {
        shape,
        x: frame,
        y: frame,
        width: round(w - frame * 2),
        height: round(w * 0.5),
        radius: round(Math.max(phone.radius - frame, 2)),
      };
    }
    case "square": {
      const size = round(w * 0.46);
      return {
        shape,
        x: round(w * 0.06),
        y: round(w * 0.06),
        width: size,
        height: size,
        radius: round(size * 0.26),
      };
    }
    case "pill": {
      const width = round(w * 0.22);
      return {
        shape,
        x: round(w * 0.08),
        y: round(w * 0.08),
        width,
        height: round(w * 0.6),
        radius: round(width / 2),
      };
    }
    case "bar": {
      const height = round(w * 0.2);
      return {
        shape,
        x: round(w * 0.06),
        y: round(phone.height * 0.09),
        width: round(w * 0.88),
        height,
        radius: round(height / 2),
      };
    }
    case "circle": {
      const size = round(w * 0.42);
      return {
        shape,
        x: round((w - size) / 2),
        y: round(w * 0.1),
        width: size,
        height: size,
        radius: round(size / 2),
      };
    }
  }
}

/** Отступ выреза от края чехла, мм: рамка и бортик выреза. Плато прилегает к рамке вплотную,
    его бортик лежит на ней */
const cameraInset = (shape: CameraShape, phone: PhoneSize) =>
  frameOf(phone) + (shape === "plateau" ? 0 : CUTOUT_RIM);

/** Пределы размеров выреза: ширина — между боковыми рамками, высота — до половины высоты телефона */
export const cameraLimits = (phone: PhoneSize, shape: CameraShape) => ({
  min: 5,
  maxWidth: phone.width - cameraInset(shape, phone) * 2,
  maxHeight: phone.height / 2,
});

/** Новый размер выреза с сохранением его центра */
export function resizeCamera(camera: Camera, size: { width?: number; height?: number }): Camera {
  const width = size.width ?? camera.width;
  const height = size.height ?? camera.height;
  return {
    ...camera,
    x: camera.x + (camera.width - width) / 2,
    y: camera.y + (camera.height - height) / 2,
    width,
    height,
  };
}

/** Не даём вырезу выйти за допустимые размеры и на рамку чехла: он остаётся внутри скруглённого
    внутреннего контура рамки (как вспышка в clampFlash), в том числе в углах */
export function clampCamera(camera: Camera, phone: PhoneSize): Camera {
  const limits = cameraLimits(phone, camera.shape);
  const inset = cameraInset(camera.shape, phone);
  const width = Math.min(Math.max(camera.width, limits.min), limits.maxWidth);
  const height = Math.min(Math.max(camera.height, limits.min), limits.maxHeight);
  const radius = Math.min(Math.max(camera.radius, 0), Math.min(width, height) / 2);
  let x = Math.min(Math.max(camera.x, inset), phone.width - inset - width);
  let y = Math.min(Math.max(camera.y, inset), phone.height - inset - height);

  // Угол выреза острее угла контура — торчал бы за дугу. Центр скругления выреза должен быть
  // не дальше reach от центра дуги контура. Проверяем один угол — ближайший к углу чехла
  const reach = phone.radius - inset - radius;
  const fromAxisX = x + width / 2 - phone.width / 2;
  const fromAxisY = y + height / 2 - phone.height / 2;
  // Насколько центр скругления выреза зашёл за центр дуги в сторону угла чехла
  const dx = Math.abs(fromAxisX) + width / 2 - phone.width / 2 + inset + reach;
  const dy = Math.abs(fromAxisY) + height / 2 - phone.height / 2 + inset + reach;
  const distance = Math.hypot(dx, dy);
  if (reach > 0 && dx > 0 && dy > 0 && distance > reach) {
    // По горизонтали — не дальше оси чехла: широкому вырезу там мешает уже соседний угол,
    // остаток добираем по вертикали
    const shiftX = Math.min(dx * (1 - reach / distance), Math.abs(fromAxisX));
    const shiftY = dy - Math.sqrt(Math.max(reach ** 2 - (dx - shiftX) ** 2, 0));
    x -= Math.sign(fromAxisX) * shiftX;
    y -= Math.sign(fromAxisY) * shiftY;
  }
  return { ...camera, width, height, x, y, radius };
}

/** Картинка, заполняющая чехол целиком (как object-fit: cover), по центру и без поворота */
export function coverLayer(layer: Layer, phone: PhoneSize): Layer {
  const scale = Math.max(phone.width / layer.naturalWidth, phone.height / layer.naturalHeight);
  return {
    ...layer,
    width: layer.naturalWidth * scale,
    height: layer.naturalHeight * scale,
    cx: phone.width / 2,
    cy: phone.height / 2,
    rotation: 0,
    flipX: false,
  };
}

/** Отразить картинку по горизонтали */
export const flipLayer = (layer: Layer): Layer => ({ ...layer, flipX: !layer.flipX });

export type LayerTransform = "scale" | "rotate";

/** Пределы ползунка масштаба, % */
export const LAYER_SCALE = { min: 5, max: 400 };

/** Масштаб картинки в процентах: 100% — заполняет чехол целиком, как сразу после загрузки */
export const layerScale = (layer: Layer, phone: PhoneSize) =>
  (layer.width / coverLayer(layer, phone).width) * 100;

/** Масштабировать вокруг центра, сохраняя текущие пропорции (их могли поменять Shift-ресайзом) */
export function scaleLayer(layer: Layer, percent: number, phone: PhoneSize): Layer {
  const width = (coverLayer(layer, phone).width * percent) / 100;
  return { ...layer, width, height: (layer.height * width) / layer.width };
}

/** Поворот для ползунка: -180…180 вместо хранимых 0…360 */
export const signedRotation = (deg: number) => (deg > 180 ? deg - 360 : deg);

export const rotateLayerTo = (layer: Layer, deg: number): Layer => ({
  ...layer,
  rotation: ((deg % 360) + 360) % 360,
});

export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
/** Большие фото уменьшаем, чтобы редактор не тормозил и макет помещался в хранилище браузера */
const MAX_SIDE = 2400;

export function validateImageFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Подойдут только JPG, PNG или WEBP";
  if (file.size > MAX_FILE_SIZE) return "Файл больше 10 МБ";
  return null;
}

/** Рисует файл на canvas, уменьшая до MAX_SIDE по большой стороне */
async function canvasFromFile(file: Blob): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Читает файл в data URL (уменьшая до MAX_SIDE) и создаёт слой, заполняющий чехол */
export async function layerFromFile(file: File, phone: PhoneSize): Promise<Layer> {
  const canvas = await canvasFromFile(file);
  // webp сохраняет прозрачность и весит меньше png; если браузер не умеет — вернёт png
  const src = canvas.toDataURL("image/webp", 0.92);
  const layer: Layer = {
    id: createId(),
    name: file.name,
    src,
    naturalWidth: canvas.width,
    naturalHeight: canvas.height,
    cx: 0,
    cy: 0,
    width: 0,
    height: 0,
    rotation: 0,
    flipX: false,
  };
  return coverLayer(layer, phone);
}

/** Предел размера сжатой картинки (референс к заказу) */
export const MAX_COMPRESSED_SIZE = 2 * 1024 * 1024;

const canvasBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Уменьшает картинку до MAX_SIDE и сжимает: webp, а если браузер не умеет его кодировать — JPEG
    (PNG для фото такого размера весит слишком много). Не уложилась в MAX_COMPRESSED_SIZE — ошибка */
export async function compressImage(file: Blob): Promise<Blob> {
  const canvas = await canvasFromFile(file);
  const encode = async (quality: { webp: number; jpeg: number }) => {
    const webp = await canvasBlob(canvas, "image/webp", quality.webp);
    return webp?.type === "image/webp" ? webp : canvasBlob(canvas, "image/jpeg", quality.jpeg);
  };
  let blob = await encode({ webp: 0.92, jpeg: 0.9 });
  if (blob && blob.size > MAX_COMPRESSED_SIZE) blob = await encode({ webp: 0.8, jpeg: 0.8 });
  if (!blob) throw new Error("Не удалось сжать картинку");
  if (blob.size > MAX_COMPRESSED_SIZE) throw new Error("После сжатия картинка больше 2 МБ");
  return blob;
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Не удалось прочитать картинку"));
    image.src = src;
  });
}

export function defaultDesign(): CaseDesign {
  const { size: phone, camera } = phonePresets[0];
  return { phone, camera: cameraPreset(camera ?? "square", phone), layers: [] };
}

/** crypto.randomUUID есть только в secure context, а дев-сервер с телефона открывают по http://192.168.x.x */
export const createId = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/* Сохранение в браузере (компоненты читают через useBrowserStore).
   Картинки лежат внутри как data URL, поэтому может не хватить места — тогда save… возвращает false */

/** Макет из конструктора для формы заказа («Добавить в заказ»). Не поместился — в заказ не попадает */
export const orderDesignStore = createBrowserStore<CaseDesign | null>(
  "constructor-order-design",
  null,
);
export const saveOrderDesign = (design: CaseDesign) => orderDesignStore.set(design);
export const clearOrderDesign = () => {
  orderDesignStore.set(null);
};

export type Variant = { id: string; design: CaseDesign };
/** Больше вариантов сохранить нельзя, пока не удалишь один из старых */
export const MAX_VARIANTS = 4;
/** Сколько картинок можно положить на чехол (потом станет до 6). Тип number, а не литерал 1:
    иначе TypeScript считает ветки для «больше одной» недостижимыми */
export const MAX_LAYERS: number = 1;

const NO_VARIANTS: Variant[] = [];
/** Сохранённые варианты. Не поместились в localStorage — остаются до перезагрузки страницы */
export const variantsStore = createBrowserStore<Variant[]>("constructor-variants", NO_VARIANTS, {
  keepUnsaved: true,
  normalize: (stored) =>
    Array.isArray(stored) ? (stored as Variant[]).slice(0, MAX_VARIANTS) : NO_VARIANTS,
});
export const saveVariants = (variants: Variant[]) => variantsStore.set(variants);

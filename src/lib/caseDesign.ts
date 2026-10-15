/* Модель макета чехла для конструктора. Все размеры — в миллиметрах, начало координат — левый верхний угол чехла. */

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

export type CaseDesign = {
    phone: PhoneSize;
    camera: Camera;
    layers: Layer[];
};

export type PhonePreset = {
    id: string;
    label: string;
    size: PhoneSize;
    /** Форма выреза, которая ставится при выборе модели; без неё сохраняется текущая */
    camera?: CameraShape;
};

/** Пресет айфона по габаритам корпуса; скругление зависит от ширины: mini — 9 мм, обычные — 10, большие — 11 */
const iphone = (id: string, label: string, height: number, width: number, camera?: CameraShape): PhonePreset => ({
    id,
    label,
    size: {width, height, radius: width < 68 ? 9 : width < 74 ? 10 : 11, frame: 3},
    camera,
});

/** Первый пресет открывается в конструкторе по умолчанию */
export const phonePresets: PhonePreset[] = [
    iphone("iphone-18-pro-max", "iPhone 18 Pro Max", 163.4, 78, "plateau"),
    iphone("iphone-18-pro", "iPhone 18 Pro", 150, 71.9, "plateau"),
    iphone("iphone-17-pro-max", "iPhone 17 Pro Max", 163.4, 78, "plateau"),
    iphone("iphone-17-pro", "iPhone 17 Pro", 150, 71.9, "plateau"),
    iphone("iphone-17-air", "iPhone 17 Air", 156.2, 74.7),
    iphone("iphone-17", "iPhone 17", 149.6, 71.5),
    iphone("iphone-16e", "iPhone 16e", 146.7, 71.5),
    iphone("iphone-16-pro-max", "iPhone 16 Pro Max", 163, 77.6),
    iphone("iphone-16-pro", "iPhone 16 Pro", 149.6, 71.5),
    iphone("iphone-16-plus", "iPhone 16 Plus", 160.9, 77.8),
    iphone("iphone-16", "iPhone 16", 147.6, 71.6),
    iphone("iphone-15-pro-max", "iPhone 15 Pro Max", 159.9, 76.7),
    iphone("iphone-15-pro", "iPhone 15 Pro", 146.6, 70.6),
    iphone("iphone-15-plus", "iPhone 15 Plus", 160.9, 77.8),
    iphone("iphone-15", "iPhone 15", 147.6, 71.6),
    iphone("iphone-14-pro-max", "iPhone 14 Pro Max", 160.7, 77.6),
    iphone("iphone-14-pro", "iPhone 14 Pro", 147.5, 71.5),
    iphone("iphone-14-plus", "iPhone 14 Plus", 160.8, 78.1),
    iphone("iphone-14", "iPhone 14", 146.7, 71.5),
    iphone("iphone-13-pro-max", "iPhone 13 Pro Max", 160.8, 78.1),
    iphone("iphone-13-pro", "iPhone 13 Pro", 146.7, 71.5),
    iphone("iphone-13", "iPhone 13", 146.7, 71.5),
    iphone("iphone-13-mini", "iPhone 13 mini", 131.5, 64.2),
    iphone("iphone-12-pro-max", "iPhone 12 Pro Max", 160.8, 78.1),
    iphone("iphone-12-pro", "iPhone 12 Pro", 146.7, 71.5),
    iphone("iphone-12", "iPhone 12", 146.7, 71.5),
    iphone("iphone-12-mini", "iPhone 12 mini", 131.5, 64.2),
    {id: "galaxy-s24", label: "Samsung Galaxy S24", size: {width: 71, height: 147, radius: 9, frame: 3}},
    {id: "pixel-8", label: "Google Pixel 8", size: {width: 71, height: 151, radius: 10, frame: 3}},
];

export const cameraShapes: { shape: CameraShape; label: string }[] = [
    {shape: "plateau", label: "Плато во всю ширину"},
    {shape: "square", label: "Квадратный блок"},
    {shape: "pill", label: "Вертикальная полоса"},
    {shape: "bar", label: "Горизонтальная полоса"},
    {shape: "circle", label: "Круглый блок"},
];

export const SIZE_LIMITS = {min: 40, max: 250};
/** Рамка чехла не тоньше 3 мм для всех размеров телефона */
export const FRAME_LIMITS = {min: 3, max: 8};

/** Толщина рамки не меньше минимума — в том числе у макетов, сохранённых раньше (без поля или с тонкой рамкой) */
export const frameOf = (phone: PhoneSize) => Math.max(phone.frame ?? FRAME_LIMITS.min, FRAME_LIMITS.min);

const round = (value: number) => Math.round(value * 10) / 10;

/** Вырез заданной формы, пропорциональный ширине телефона */
export function cameraPreset(shape: CameraShape, phone: PhoneSize): Camera {
    const w = phone.width;
    switch (shape) {
        case "plateau": {
            // Прилегает к рамке сверху и с боков, углы повторяют внутреннее скругление рамки
            const frame = frameOf(phone);
            return {
                shape, x: frame, y: frame, width: round(w - frame * 2), height: round(w * .5),
                radius: round(Math.max(phone.radius - frame, 2)),
            };
        }
        case "square": {
            const size = round(w * .46);
            return {shape, x: round(w * .06), y: round(w * .06), width: size, height: size, radius: round(size * .26)};
        }
        case "pill": {
            const width = round(w * .22);
            return {shape, x: round(w * .08), y: round(w * .08), width, height: round(w * .6), radius: round(width / 2)};
        }
        case "bar": {
            const height = round(w * .2);
            return {shape, x: round(w * .06), y: round(phone.height * .09), width: round(w * .88), height, radius: round(height / 2)};
        }
        case "circle": {
            const size = round(w * .42);
            return {shape, x: round((w - size) / 2), y: round(w * .1), width: size, height: size, radius: round(size / 2)};
        }
    }
}

/** Пределы размеров выреза: ширина — до ширины телефона, высота — до половины его высоты */
export const cameraLimits = (phone: PhoneSize) => ({min: 5, maxWidth: phone.width, maxHeight: phone.height / 2});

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

/** Не даём вырезу выйти за пределы чехла и допустимых размеров */
export function clampCamera(camera: Camera, phone: PhoneSize): Camera {
    const limits = cameraLimits(phone);
    const width = Math.min(Math.max(camera.width, limits.min), limits.maxWidth);
    const height = Math.min(Math.max(camera.height, limits.min), limits.maxHeight);
    return {
        ...camera,
        width,
        height,
        x: Math.min(Math.max(camera.x, 0), phone.width - width),
        y: Math.min(Math.max(camera.y, 0), phone.height - height),
        radius: Math.min(Math.max(camera.radius, 0), Math.min(width, height) / 2),
    };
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

export const ACCEPTED_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
/** Большие фото уменьшаем, чтобы редактор не тормозил и макет помещался в хранилище браузера */
const MAX_SIDE = 2400;

export function validateImageFile(file: File): string | null {
    if (!ACCEPTED_TYPES.includes(file.type)) return "Подойдут только JPG, PNG или WEBP";
    if (file.size > MAX_FILE_SIZE) return "Файл больше 10 МБ";
    return null;
}

/** Читает файл в data URL (уменьшая до MAX_SIDE) и создаёт слой, заполняющий чехол */
export async function layerFromFile(file: File, phone: PhoneSize): Promise<Layer> {
    const url = URL.createObjectURL(file);
    try {
        const image = await loadImage(url);
        const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
        const width = Math.round(image.naturalWidth * scale);
        const height = Math.round(image.naturalHeight * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
        // webp сохраняет прозрачность и весит меньше png; если браузер не умеет — вернёт png
        const src = canvas.toDataURL("image/webp", .92);
        const layer: Layer = {
            id: crypto.randomUUID(),
            name: file.name,
            src,
            naturalWidth: width,
            naturalHeight: height,
            cx: 0, cy: 0, width: 0, height: 0, rotation: 0, flipX: false,
        };
        return coverLayer(layer, phone);
    } finally {
        URL.revokeObjectURL(url);
    }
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
    const {size: phone, camera} = phonePresets[0];
    return {phone, camera: cameraPreset(camera ?? "square", phone), layers: []};
}

/* Сохранение в браузере. Картинки лежат внутри как data URL, поэтому может не хватить места — тогда false */
const ORDER_KEY = "constructor-order-design";
const VARIANTS_KEY = "constructor-variants";

function save(key: string, value: unknown) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch {
        return false;
    }
}

function load<T>(key: string): T | null {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) as T : null;
    } catch {
        return null;
    }
}

export const saveOrderDesign = (design: CaseDesign) => save(ORDER_KEY, design);
export const loadOrderDesign = () => load<CaseDesign>(ORDER_KEY);
export const clearOrderDesign = () => {
    try {
        localStorage.removeItem(ORDER_KEY);
    } catch {
        // хранилище недоступно — нечего удалять
    }
};

export type Variant = { id: string; design: CaseDesign };
/** Больше вариантов сохранить нельзя, пока не удалишь один из старых */
export const MAX_VARIANTS = 4;
export const saveVariants = (variants: Variant[]) => save(VARIANTS_KEY, variants);
export const loadVariants = () => (load<Variant[]>(VARIANTS_KEY) ?? []).slice(0, MAX_VARIANTS);

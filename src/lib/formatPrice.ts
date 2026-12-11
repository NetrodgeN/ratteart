/** Цена в рублях: 1 500 ₽. Отдельно от content.ts — его нельзя импортировать в клиентские компоненты */
export const formatPrice = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;

/** Настоящая цена из админки: число больше нуля. Пустое, 0 и отрицательное не показываем — «0 ₽» хуже, чем ничего */
export const isRealPrice = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/** Строка про эскиз под ценой росписи: итог с эскизом, чтобы не складывать в уме.
    Нет одной из цен — сумму не посчитать: показываем, что известно */
export const sketchNote = (painting: number, sketch: number): string => {
  if (!isRealPrice(sketch)) return "эскиз по договорённости";
  if (!isRealPrice(painting)) return `эскиз — ${formatPrice(sketch)}`;
  return `с эскизом — ${formatPrice(painting + sketch)}`;
};

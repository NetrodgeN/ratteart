/** Цена в рублях: 1 500 ₽. Отдельно от content.ts — его нельзя импортировать в клиентские компоненты */
export const formatPrice = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;

/** Настоящая цена из админки: число больше нуля. Пустое, 0 и отрицательное не показываем — «0 ₽» хуже, чем ничего */
export const isRealPrice = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value) && value > 0;

/** Неразрывный пробел */
const NBSP = String.fromCharCode(0xa0);

/** Строка про эскиз под ценой росписи: сколько эскиз добавляет к ней.
    Неразрывный пробел после «+»: в узкой кнопке LevelJump перенос только после «эскиз» */
export const sketchNote = (sketch: number): string =>
  isRealPrice(sketch) ? `эскиз +${NBSP}${formatPrice(sketch)}` : "эскиз по договорённости";

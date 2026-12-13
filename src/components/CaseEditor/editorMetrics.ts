/* Размеры редактора в пикселях экрана: от масштаба холста не зависят */

/** Сторона угловой ручки */
export const HANDLE_PX = 10;
/** Насколько ручка поворота выше картинки */
export const ROTATE_OFFSET_PX = 26;
/** Поля вокруг чехла (CSS padding у <svg>): сверху над картинкой во весь чехол помещается
    ручка поворота, снизу и по бокам — угловые ручки */
export const PAD_TOP_PX = ROTATE_OFFSET_PX + HANDLE_PX + 6;
export const PAD_PX = HANDLE_PX + 10;
/** Примагничивание к осям чехла */
export const SNAP_PX = 6;
/** Радиус области захвата вспышки на экране не меньше, px: сама вспышка мельче пальца */
export const FLASH_HIT_PX = 16;

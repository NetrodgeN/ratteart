import sharp from "sharp";

type PhotoFile = { data: Buffer; size: number };

/** Форматы, которые sharp и читает, и пишет. Качество с запасом: фото сжимается ещё раз */
const ENCODING = {
  jpeg: { quality: 95 },
  webp: { quality: 95 },
  png: {},
};

/**
 * Телефон часто сохраняет вертикальный снимок лёжа, с пометкой «повернуть» в EXIF. Браузер её учитывает,
 * а Payload пишет в базу ширину и высоту без поворота, и рамка под фото выходит горизонтальной.
 * Поэтому такое фото поворачиваем на самом деле; остальные файлы не трогаем
 */
export async function makeUpright(file: PhotoFile) {
  try {
    const image = sharp(file.data);
    const { format, orientation = 1, pages = 1 } = await image.metadata();
    // Анимация: sharp повернул бы только первый кадр, а остальные пропали бы
    if (orientation === 1 || pages > 1 || !(format in ENCODING)) return;
    const upright = format as keyof typeof ENCODING;
    const data = await image
      .autoOrient()
      .keepIccProfile()
      .toFormat(upright, ENCODING[upright])
      .toBuffer();
    file.data = data;
    file.size = data.length;
  } catch {
    // Не картинка или файл повреждён: принимать ли его, решает Payload
  }
}

import { randomUUID } from "node:crypto";

/** Предел длины имени файла в большинстве файловых систем (NAME_MAX), в байтах */
export const MAX_FILENAME_BYTES = 255;
/** Длиннее — уже не расширение картинки, а часть имени вроде «фото.с.моря» */
const MAX_EXTENSION_BYTES = 10;

const encoder = new TextEncoder();
const byteLength = (text: string) => encoder.encode(text).length;

/** Начало строки не длиннее maxBytes байт, не разрывая многобайтовые символы */
const cutToBytes = (text: string, maxBytes: number) => {
  let result = "";
  let bytes = 0;
  for (const char of text) {
    bytes += byteLength(char);
    if (bytes > maxBytes) break;
    result += char;
  }
  return result;
};

/**
 * Уникальное имя файла: исходное, затем «-UUID» и расширение. Исходное остаётся в начале,
 * чтобы файл было видно в админке. Основа обрезается так, чтобы всё имя уместилось в 255 байт:
 * имя присылает клиент, и длинное после добавления UUID падало бы на записи с ENAMETOOLONG
 */
export function uniqueFilename(name: string, id: string = randomUUID()) {
  const dot = name.lastIndexOf(".");
  const hasExtension = dot > 0 && byteLength(name.slice(dot)) <= MAX_EXTENSION_BYTES;
  const base = hasExtension ? name.slice(0, dot) : name;
  const extension = hasExtension ? name.slice(dot) : "";
  const suffix = `-${id}${extension}`;
  return `${cutToBytes(base, MAX_FILENAME_BYTES - byteLength(suffix)) || "file"}${suffix}`;
}

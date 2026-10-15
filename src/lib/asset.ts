/** Путь к файлу из /public с учётом basePath (next/image сам его не добавляет) */
export function asset(path: string) {
    return `${process.env.BASE_PATH ?? ""}${path}`;
}

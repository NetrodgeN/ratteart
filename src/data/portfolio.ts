export type PortfolioItem = {
    id: string;
    title: string;
    type: string;
    /** Пропорции фото (ширина / высота) */
    ratio: number;
    /** Начальное число лайков (до появления бэкенда) */
    likes: number;
    /** Путь к фото в /public, например "/portfolio/forest-spirit.jpg". Пока фото нет — рисуется заглушка */
    src?: string;
    /** Параметры заглушки */
    color: "mint" | "coral" | "lilac";
    symbol: string;
    bg: string;
};

// Фото пока вырезаны из макета (низкое разрешение) — заменить на настоящие снимки работ
export const portfolio: PortfolioItem[] = [
    {id: "silver-swordsman", title: "Серебряный мечник", type: "аниме", ratio: 4 / 5, likes: 42, src: "/portfolio/work-01.jpg", color: "coral", symbol: "★", bg: "#ffe3c2"},
    {id: "blue-maiden", title: "Синяя дева", type: "аниме", ratio: 4 / 5, likes: 37, src: "/portfolio/work-02.jpg", color: "mint", symbol: "✦", bg: "#e4f1fb"},
    {id: "sakura", title: "Сакура", type: "аниме", ratio: 4 / 5, likes: 58, src: "/portfolio/work-03.jpg", color: "coral", symbol: "✿", bg: "#ffe0e4"},
    {id: "masked-ninja", title: "Ниндзя в маске", type: "игры", ratio: 4 / 5, likes: 24, src: "/portfolio/work-04.jpg", color: "mint", symbol: "⚔", bg: "#d9f3ee"},
    {id: "lilac-pandas", title: "Лиловая и панды", type: "аниме", ratio: 4 / 5, likes: 31, src: "/portfolio/work-05.jpg", color: "lilac", symbol: "◆", bg: "#efe4ff"},
    {id: "scarlet-gaze", title: "Алый взгляд", type: "аниме", ratio: 4 / 5, likes: 46, src: "/portfolio/work-06.jpg", color: "coral", symbol: "☾", bg: "#fff1b8"},
    {id: "totoro", title: "Лесной дух", type: "аниме", ratio: 4 / 5, likes: 64, src: "/portfolio/work-07.jpg", color: "mint", symbol: "✧", bg: "#d9f3ee"},
    {id: "hero-in-red", title: "Герой в красном", type: "игры", ratio: 4 / 5, likes: 27, src: "/portfolio/work-08.jpg", color: "lilac", symbol: "✶", bg: "#ffe3c2"},
    {id: "sky-princess", title: "Небесная принцесса", type: "аниме", ratio: 4 / 5, likes: 19, src: "/portfolio/work-09.jpg", color: "mint", symbol: "♥", bg: "#ffe0e4"},
];

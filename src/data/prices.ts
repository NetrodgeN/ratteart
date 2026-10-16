import type {IconName} from "@/components/Icon/Icon";

export type LevelId = "easy" | "medium" | "hard";

export type Level = {
    id: LevelId;
    title: string;
    /** Подпись латиницей под названием и в шапке таблицы */
    label: string;
    stars: number;
    /** Пример работы этого уровня (путь в /public) */
    photo: string;
    lead: string;
    points: string[];
};

// Фото пока вырезаны из макета портфолио — заменить на настоящие примеры уровней
export const levels: Level[] = [
    {
        id: "easy",
        title: "Легкий",
        label: "easy",
        stars: 1,
        photo: "/portfolio/work-01.jpg",
        lead: "Низкая детализация:",
        points: [
            "освещение — без теней/простые тени",
            "цвета — до 10",
            "поза — простой ракурс, статичная поза/портрет",
        ],
    },
    {
        id: "medium",
        title: "Средний",
        label: "medium",
        stars: 2,
        photo: "/portfolio/work-02.jpg",
        lead: "Средняя детализация:",
        points: [
            "освещение — проработанные тени",
            "цвета — больше 10, разноцветные детали, разделённые лайном",
            "поза — средняя сложность, бюст/по пояс/во весь рост",
            "дополнительные предметы, антураж, фон",
        ],
    },
    {
        id: "hard",
        title: "Сложная",
        label: "hard",
        stars: 3,
        photo: "/portfolio/work-06.jpg",
        lead: "Высокая детализация:",
        points: [
            "освещение — сложные световые решения, блики, акценты",
            "цвета — много цветов и оттенков, разноцветные области, цветной лайн",
            "поза — динамика, движение",
            "не абстрактный фон, детализированное окружение",
        ],
    },
];

export type PriceRow = {
    icon: IconName;
    title: string;
    note: string;
} & ({ prices: Record<LevelId, number> } | { text: string });

export const priceRows: PriceRow[] = [
    {icon: "pencil", title: "Разработка эскиза", note: "опционально", prices: {easy: 1000, medium: 2000, hard: 3000}},
    {icon: "brush", title: "Роспись чехла", note: "основная услуга", prices: {easy: 3000, medium: 6000, hard: 9000}},
    {icon: "phone", title: "Чехол", note: "входит в итоговую цену", text: "Цена зависит от модели и бренда"},
    {
        icon: "truck",
        title: "Доставка",
        note: "входит в итоговую цену",
        text: "По тарифам почты / курьерских служб. Рассчитывается отдельно.",
    },
];

export const formatPrice = (value: number) => `${value.toLocaleString("ru-RU")} ₽`;

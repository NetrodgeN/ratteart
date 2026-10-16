import type {Field, GlobalConfig} from "payload";
import {isLoggedIn} from "../access";

const levels = [
    {name: "easy", label: "Лёгкий"},
    {name: "medium", label: "Средний"},
    {name: "hard", label: "Сложный"},
] as const;

/** Цена по трём уровням в одну строку */
const priceRow = (name: string, label: string): Field => ({
    name,
    label,
    type: "group",
    fields: [{
        type: "row",
        fields: levels.map((level) => ({name: level.name, label: `${level.label}, ₽`, type: "number" as const, required: true, min: 0})),
    }],
});

/** Страница «Цены»: описание уровней сложности и таблица цен. Звёзды и подписи easy/medium/hard заданы в коде */
export const Prices: GlobalConfig = {
    slug: "prices",
    label: "Цены",
    admin: {group: "Контент"},
    access: {
        read: () => true,
        update: isLoggedIn,
    },
    fields: [
        {
            type: "tabs",
            tabs: [
                {
                    label: "Уровни сложности",
                    fields: levels.map((level): Field => ({
                        name: level.name,
                        label: level.label,
                        type: "group",
                        fields: [
                            {
                                type: "row",
                                fields: [
                                    {name: "title", label: "Название", type: "text", required: true},
                                    {name: "lead", label: "Подзаголовок", type: "text", required: true},
                                ],
                            },
                            {
                                name: "points",
                                label: "Признаки уровня",
                                labels: {singular: "Признак", plural: "Признаки"},
                                type: "array",
                                fields: [{name: "text", label: "Текст", type: "text", required: true}],
                            },
                            {name: "photo", label: "Пример работы", type: "upload", relationTo: "media", required: true},
                        ],
                    })),
                },
                {
                    label: "Таблица цен",
                    fields: [
                        priceRow("sketch", "Разработка эскиза"),
                        priceRow("painting", "Роспись чехла"),
                        {name: "caseNote", label: "Чехол — текст в таблице", type: "text", required: true},
                        {name: "deliveryNote", label: "Доставка — текст в таблице", type: "text", required: true},
                    ],
                },
            ],
        },
    ],
};

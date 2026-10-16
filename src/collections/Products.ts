import type {CollectionConfig} from "payload";
import {isAdmin, isLoggedIn} from "../access";

export const productStatuses = [
    {label: "В наличии", value: "available"},
    {label: "Забронирован", value: "reserved"},
    {label: "Продан", value: "sold"},
];

/** Готовые чехлы на продажу (/shop). Порядок на сайте — как в списке админки (перетаскиванием) */
export const Products: CollectionConfig = {
    slug: "products",
    labels: {singular: "Готовый чехол", plural: "Готовые чехлы"},
    orderable: true,
    admin: {
        useAsTitle: "title",
        defaultColumns: ["title", "phoneModel", "price", "status", "photo"],
        group: "Контент",
        description: "Порядок чехлов на сайте такой же, как здесь: перетащите строку, чтобы поменять. "
            + "Проданные остаются на сайте с пометкой «Продан» — скройте их снятием галочки «Показывать на сайте».",
    },
    access: {
        // Посетители видят только опубликованные чехлы, вошедшие в админку — все
        read: ({req}) => req.user ? true : {visible: {equals: true}},
        create: isLoggedIn,
        update: isLoggedIn,
        delete: isAdmin,
    },
    fields: [
        {
            name: "status",
            label: "Статус",
            type: "select",
            required: true,
            defaultValue: "available",
            options: productStatuses,
            admin: {position: "sidebar", description: "Купить можно только чехол «В наличии»"},
        },
        {
            name: "visible",
            label: "Показывать на сайте",
            type: "checkbox",
            defaultValue: true,
            index: true,
            admin: {position: "sidebar"},
        },
        {name: "title", label: "Название", type: "text", required: true},
        {
            type: "row",
            fields: [
                {name: "phoneModel", label: "Модель телефона", type: "text", required: true},
                {name: "price", label: "Цена, ₽", type: "number", required: true, min: 0},
            ],
        },
        {name: "photo", label: "Фото", type: "upload", relationTo: "media", required: true},
        {
            name: "description",
            label: "Описание",
            type: "textarea",
            admin: {description: "Пара предложений: что нарисовано, материал, особенности"},
        },
    ],
};

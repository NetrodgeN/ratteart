import type {CollectionConfig} from "payload";
import {isAdmin, isLoggedIn} from "../access";

export const orderStatuses = [
    {label: "Новый", value: "new"},
    {label: "Обсуждение", value: "discussion"},
    {label: "Эскиз", value: "sketch"},
    {label: "Роспись", value: "painting"},
    {label: "Готов", value: "ready"},
    {label: "Отправлен", value: "shipped"},
    {label: "Отменён", value: "cancelled"},
];

export const orderLevels = [
    {label: "Лёгкий", value: "easy"},
    {label: "Средний", value: "medium"},
    {label: "Сложный", value: "hard"},
];

/** Заказы с сайта. Создаются формой /order (Server Action), читают и меняют только вошедшие в админку */
export const Orders: CollectionConfig = {
    slug: "orders",
    labels: {singular: "Заказ", plural: "Заказы"},
    admin: {
        useAsTitle: "name",
        defaultColumns: ["name", "contact", "status", "createdAt"],
        group: "Заказы",
    },
    defaultSort: "-createdAt",
    access: {
        create: isLoggedIn,
        read: isLoggedIn,
        update: isLoggedIn,
        delete: isAdmin,
    },
    fields: [
        {
            name: "status",
            label: "Статус",
            type: "select",
            required: true,
            defaultValue: "new",
            options: orderStatuses,
            index: true,
            admin: {position: "sidebar"},
        },
        {
            name: "notes",
            label: "Заметки художника",
            type: "textarea",
            admin: {position: "sidebar", description: "Клиент их не видит"},
        },
        {
            type: "row",
            fields: [
                {name: "name", label: "Имя", type: "text", required: true},
                {name: "contact", label: "Контакт", type: "text", required: true},
            ],
        },
        {
            type: "row",
            fields: [
                {name: "phoneModel", label: "Модель телефона", type: "text"},
                {name: "level", label: "Уровень сложности", type: "select", options: orderLevels},
            ],
        },
        {
            name: "product",
            label: "Готовый чехол",
            type: "relationship",
            relationTo: "products",
            admin: {description: "Заполнено, если клиент покупает готовый чехол с витрины /shop"},
        },
        {name: "idea", label: "Идея", type: "textarea", required: true},
        {
            name: "preview",
            label: "Превью макета из конструктора",
            type: "upload",
            relationTo: "order-files",
        },
        {
            name: "sources",
            label: "Картинки клиента из конструктора",
            type: "upload",
            relationTo: "order-files",
            hasMany: true,
        },
        {
            // Технические данные макета: художнику обычно хватает превью, поэтому свёрнуто
            type: "collapsible",
            label: "Макет: размеры и расположение картинок",
            admin: {initCollapsed: true},
            fields: [{name: "design", label: "Макет", type: "json", admin: {readOnly: true}}],
        },
        {
            name: "consentAt",
            label: "Согласие на обработку персональных данных",
            type: "date",
            required: true,
            admin: {
                readOnly: true,
                position: "sidebar",
                date: {pickerAppearance: "dayAndTime", displayFormat: "dd.MM.yyyy, HH:mm"},
            },
        },
    ],
};

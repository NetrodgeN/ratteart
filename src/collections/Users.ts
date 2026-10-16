import type {CollectionConfig} from "payload";
import {isAdmin, isAdminField, isAdminOrSelf} from "../access";

/** Пользователи админки (художник и разработчик). У клиентов аккаунтов нет */
export const Users: CollectionConfig = {
    slug: "users",
    labels: {singular: "Пользователь", plural: "Пользователи"},
    admin: {
        useAsTitle: "email",
        defaultColumns: ["email", "role"],
        group: "Настройки",
    },
    auth: true,
    access: {
        // Первого пользователя Payload создаёт сам (экран «создать первого пользователя»)
        create: isAdmin,
        read: isAdminOrSelf,
        update: isAdminOrSelf,
        delete: isAdmin,
    },
    hooks: {
        beforeChange: [
            // Первый пользователь — всегда администратор, иначе некому будет добавить остальных
            async ({data, operation, req}) => {
                if (operation === "create") {
                    const {totalDocs} = await req.payload.count({collection: "users", req});
                    if (totalDocs === 0) data.role = "admin";
                }
                return data;
            },
        ],
    },
    fields: [
        {
            name: "role",
            label: "Роль",
            type: "select",
            required: true,
            defaultValue: "artist",
            saveToJWT: true,
            options: [
                {label: "Администратор", value: "admin"},
                {label: "Художник", value: "artist"},
            ],
            // Менять роли может только администратор
            access: {create: isAdminField, update: isAdminField},
        },
    ],
};

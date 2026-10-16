import type {CollectionConfig} from "payload";

/** Пользователи админки (художник и разработчик). У клиентов аккаунтов нет */
export const Users: CollectionConfig = {
    slug: "users",
    labels: {singular: "Пользователь", plural: "Пользователи"},
    admin: {
        useAsTitle: "email",
    },
    auth: true,
    fields: [],
};

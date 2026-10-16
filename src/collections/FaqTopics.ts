import type {CollectionConfig} from "payload";
import {isAdmin, isLoggedIn} from "../access";

/** Темы страницы «Вопросы»: в каждой — список вопросов с ответами */
export const FaqTopics: CollectionConfig = {
    slug: "faq-topics",
    labels: {singular: "Тема вопросов", plural: "Вопросы"},
    orderable: true,
    admin: {
        useAsTitle: "title",
        group: "Контент",
        description: "Порядок тем на странице такой же, как здесь: перетащите строку, чтобы поменять.",
    },
    access: {
        read: () => true,
        create: isLoggedIn,
        update: isLoggedIn,
        delete: isAdmin,
    },
    fields: [
        {name: "title", label: "Тема", type: "text", required: true},
        {
            name: "questions",
            label: "Вопросы",
            labels: {singular: "Вопрос", plural: "Вопросы"},
            type: "array",
            minRows: 1,
            fields: [
                {name: "question", label: "Вопрос", type: "text", required: true},
                {name: "answer", label: "Ответ", type: "textarea", required: true},
            ],
        },
    ],
};

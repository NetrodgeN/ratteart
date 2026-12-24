import type { GlobalConfig } from "payload";
import { isLoggedIn } from "../access";
import { INDEXABLE_PAGES } from "../lib/indexablePages";
import { PAGE_SNIPPETS, snippetKey } from "../lib/snippets";

/** Сниппеты страниц: по группе полей на каждую индексируемую страницу. Пустое поле на сайте заменяется
    текстом из кода (resolveSnippet), он же виден в поле серым */
export const Seo: GlobalConfig = {
  slug: "seo",
  label: "SEO",
  admin: {
    group: "Настройки",
    description:
      "Заголовок и описание каждой страницы в поиске. Если поле пустое, на сайте текст по умолчанию: он виден в поле серым.",
  },
  // Сайт читает глобал на сервере, в обход прав: через API он нужен только админке
  access: { read: isLoggedIn, update: isLoggedIn },
  fields: INDEXABLE_PAGES.map((path) => {
    const { label, title, description } = PAGE_SNIPPETS[path];
    return {
      name: snippetKey(path),
      label: `${label} (${path})`,
      type: "group",
      fields: [
        { name: "title", label: "Заголовок", type: "text", admin: { placeholder: title } },
        {
          name: "description",
          label: "Описание",
          type: "textarea",
          admin: { placeholder: description },
        },
      ],
    };
  }),
};

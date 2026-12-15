import type { LevelId } from "@/lib/content";

/** Самый популярный уровень росписи: помечен «Популярный выбор» на /prices и в ценах на главной.
    Отдельный модуль: константу из клиентского LevelsSwitch серверный компонент не прочитает */
export const POPULAR_LEVEL: LevelId = "medium";

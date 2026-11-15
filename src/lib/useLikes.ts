"use client";

import {useCallback} from "react";
import {createBrowserStore} from "@/lib/browserStore";
import {useBrowserStore} from "@/lib/useBrowserStore";

const NO_LIKES: string[] = [];

/** Лайки текущего посетителя. Пока нет бэкенда, хранятся в localStorage браузера;
    если оно недоступно (приватный режим и т.п.) — живут до перезагрузки страницы */
const likesStore = createBrowserStore<string[]>("portfolio-likes", NO_LIKES, {
    keepUnsaved: true,
    normalize: (stored) => Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : NO_LIKES,
});

export function useLikes() {
    const liked = useBrowserStore(likesStore);

    const toggle = useCallback((id: string) => {
        const current = likesStore.get();
        likesStore.set(current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    }, []);

    const isLiked = useCallback((id: string) => liked.includes(id), [liked]);

    return {isLiked, toggle};
}

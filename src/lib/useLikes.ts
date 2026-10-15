"use client";

import {useCallback, useEffect, useState} from "react";

const STORAGE_KEY = "portfolio-likes";

/** Лайки текущего посетителя. Пока нет бэкенда, хранятся в localStorage браузера. */
export function useLikes() {
    const [liked, setLiked] = useState<string[]>([]);

    useEffect(() => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) setLiked(JSON.parse(raw));
        } catch {
            // хранилище недоступно (приватный режим и т.п.) — просто без сохранения
        }
    }, []);

    const toggle = useCallback((id: string) => {
        setLiked((prev) => {
            const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            } catch {
                // см. выше
            }
            return next;
        });
    }, []);

    const isLiked = useCallback((id: string) => liked.includes(id), [liked]);

    return {isLiked, toggle};
}

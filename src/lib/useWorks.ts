"use client";

import { useConfig } from "@payloadcms/ui";
import { useEffect, useState } from "react";
import { asset } from "@/lib/asset";
import type { Media, Portfolio } from "@/payload-types";

/** Работа портфолио в виде, нужном выбору работы в админке */
export type Work = { id: number; title: string; src: string };

const toWork = (doc: Portfolio): Work => ({
  id: doc.id,
  title: doc.title,
  // Фото могли удалить из медиафайлов — тогда photo: null
  src: doc.photo && typeof doc.photo === "object" ? ((doc.photo as Media).url ?? "") : "",
});

/** Работы портфолио из REST API админки, в порядке из админки. works: null — ещё грузятся;
    failed — запрос не удался (например, истекла сессия), это не то же, что пустое портфолио */
export function useWorks() {
  const { config } = useConfig();
  const [works, setWorks] = useState<Work[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(asset(`${config.routes.api}/portfolio?depth=1&limit=500&sort=_order`), {
      credentials: "include",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<{ docs: Portfolio[] }>;
      })
      .then(({ docs }) => setWorks(docs.map(toWork)))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [config.routes.api]);
  return { works, failed };
}

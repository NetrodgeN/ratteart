"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useBrowserValue } from "@/lib/useBrowserValue";

/** Пауза после последнего изменения формы: не перечитывать страницу на каждую букву */
const FORM_CHANGE_DELAY_MS = 1000;

/** Для страницы в Live Preview админки: перечитывает страницу с сервера, и превью показывает
    свежий черновик. Админка и сайт — один origin.
    RefreshRouteOnSave реагирует на сохранение (в том числе автосохранение). «Вернуться
    к опубликованному» сохраняет отдельным запросом, без этого события, но сбрасывает форму —
    поэтому ещё и перечитываем после изменений формы (payload-live-preview) */
export default function LivePreviewRefresh() {
  const router = useRouter();
  const origin = useBrowserValue(() => window.location.origin, "");

  useEffect(() => {
    if (!origin) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onMessage = (event: MessageEvent<unknown>) => {
      const { data } = event;
      const isFormChange =
        typeof data === "object"
        && data !== null
        && "type" in data
        && data.type === "payload-live-preview";
      if (event.origin !== origin || !isFormChange) return;
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), FORM_CHANGE_DELAY_MS);
    };
    window.addEventListener("message", onMessage);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
  }, [origin, router]);

  if (!origin) return null;
  return (
    <RefreshRouteOnSave
      refresh={() => router.refresh()}
      serverURL={origin}
    />
  );
}

"use client";

import { RefreshRouteOnSave } from "@payloadcms/live-preview-react";
import { useRouter } from "next/navigation";
import { useBrowserValue } from "@/lib/useBrowserValue";

/** Для страницы в Live Preview админки: после каждого (авто)сохранения перечитывает
    страницу с сервера, и превью показывает свежий черновик. Админка и сайт — один origin */
export default function LivePreviewRefresh() {
  const router = useRouter();
  const origin = useBrowserValue(() => window.location.origin, "");
  if (!origin) return null;
  return (
    <RefreshRouteOnSave
      refresh={() => router.refresh()}
      serverURL={origin}
    />
  );
}

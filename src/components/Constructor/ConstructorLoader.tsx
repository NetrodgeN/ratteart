"use client";

import Constructor from "@/components/Constructor/Constructor";
import { constructorDraftStore } from "@/lib/constructorDraftStore";
import { useBrowserStore } from "@/lib/useBrowserStore";

/** Открывает конструктор с рабочим макетом из браузера (src/lib/constructorDraftStore.ts).
    Макет читается не мгновенно, а useState в конструкторе берёт начальное значение один раз, поэтому после чтения
    конструктор монтируется заново сменой key. key зависит только от ready: автосохранение меняет стор
    на каждое изменение и перемонтировать конструктор не должно */
export default function ConstructorLoader() {
  const { ready, design } = useBrowserStore(constructorDraftStore);
  return (
    <Constructor
      key={ready ? "ready" : "loading"}
      initialDesign={design ?? undefined}
      loading={!ready}
    />
  );
}

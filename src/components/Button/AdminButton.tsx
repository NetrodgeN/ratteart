"use client";
import { useState } from "react";
import { Button } from "@payloadcms/ui";

/** Действие в форме админки. Стили кнопок сайта и Payload используют один класс .btn,
 * поэтому здесь используем оформление активной темы Payload. Форму не отправляем. */
export default function AdminButton({
  children,
  action,
}: {
  children: string;
  action: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  function run() {
    setBusy(true);
    void action().finally(() => setBusy(false));
  }
  return (
    <Button
      type="button"
      disabled={busy}
      onClick={run}>
      {busy ? "Отправляем…" : children}
    </Button>
  );
}

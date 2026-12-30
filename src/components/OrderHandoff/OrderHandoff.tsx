"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import { TELEGRAM_USERNAME, telegramOrderLink } from "@/lib/contacts";
import { useBrowserValue } from "@/lib/useBrowserValue";
import "./OrderHandoff.css";

/** Буфер обмена есть только в secure context */
const hasClipboard = () => Boolean(navigator.clipboard);

/**
 * После заявки: номер заказа и кнопка в личку Сони с готовым сообщением. Telegram открывает только сам клиент.
 * Подсказка с ником появляется после нажатия кнопки — на случай, если Telegram не открылся; нажатие на ник его копирует.
 * Общий для формы заказа и будущей корзины
 */
export default function OrderHandoff({ orderId }: { orderId: number }) {
  // Проверяем после гидратации, чтобы не разойтись с серверной разметкой
  const clipboardAvailable = useBrowserValue(hasClipboard, false);
  const [copyFailed, setCopyFailed] = useState(false);
  // Что скопировано последним — подтверждение у этой кнопки
  const [copied, setCopied] = useState<"number" | "nick" | null>(null);
  const [telegramClicked, setTelegramClicked] = useState(false);
  const canCopy = clipboardAvailable && !copyFailed;
  const nick = `@${TELEGRAM_USERNAME}`;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (what: "number" | "nick") => {
    try {
      await navigator.clipboard.writeText(what === "number" ? String(orderId) : nick);
      setCopied(what);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <div className="order-handoff">
      {/* Этикетка с номером: Соня выводит его от руки и подчёркивает мазком */}
      <div className="order-handoff-tag">
        <span>Номер заявки</span>
        <div>
          <span
            className={
              copied === "number" ? "order-handoff-number is-copied" : "order-handoff-number"
            }>
            <b>№{orderId}</b>
            {/* Мазок кисти, как в шкале сложности на «Ценах»: с нажимом слева и сходом на нет справа */}
            <svg
              viewBox="0 0 22 10"
              preserveAspectRatio="none"
              aria-hidden="true">
              <path d="M1.4 6.9C3.6 4.2 9.4 2.4 20 2.2c.9 0 1.2 1.1.4 1.4C15.6 5.3 9.4 7.4 3 8.6 1.6 8.9.7 7.8 1.4 6.9z" />
            </svg>
          </span>
          {canCopy && (
            <Button
              color="line"
              size="sm"
              onClick={() => void copy("number")}>
              {copied === "number" ? "скопировано" : "скопировать"}
            </Button>
          )}
        </div>
        <span
          className="order-handoff-status"
          role="status">
          {copied === "number" ? "Номер скопирован" : copied === "nick" ? "Ник скопирован" : ""}
        </span>
      </div>

      <p>Номер заявки уже в сообщении — просто отправь его, и обсудим детали, оплату и доставку.</p>
      <Button
        color="ink"
        size="lg"
        href={telegramOrderLink(orderId)}
        target="_blank"
        data-telegram-place="handoff"
        onClick={() => setTelegramClicked(true)}
        iconStart={<Icon name="send" />}>
        Написать мне в Telegram
      </Button>
      {telegramClicked && (
        <p className="order-handoff-fallback">
          Не открылось? Найди меня в Telegram:{" "}
          {canCopy ? (
            <button
              type="button"
              className="order-handoff-nick"
              aria-label={`Скопировать ник ${nick}`}
              onClick={() => void copy("nick")}>
              {nick}
            </button>
          ) : (
            <b>{nick}</b>
          )}
          {copied === "nick" && <span aria-hidden="true"> — скопировано</span>}
        </p>
      )}
    </div>
  );
}

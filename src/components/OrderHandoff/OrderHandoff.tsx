"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import { goals } from "@/lib/analyticsGoals";
import { TELEGRAM_USERNAME, telegramOrderLink } from "@/lib/contacts";
import { useBrowserValue } from "@/lib/useBrowserValue";
import "./OrderHandoff.css";

/** Через сколько после заявки сами открываем Telegram: успеть увидеть, что заявка ушла, и номер */
const TELEGRAM_REDIRECT_MS = 4000;

/** Буфер обмена есть только в secure context */
const hasClipboard = () => Boolean(navigator.clipboard);

/**
 * После заявки клиент сразу пишет Соне в Telegram: через 4 секунд открываем личку с номером заказа в новой вкладке —
 * сайт с номером заявки остаётся открытым. Вкладку без клика браузер может заблокировать (клик по «Отправить»
 * к этому времени уже «остыл»): тогда просим нажать кнопку. Общий для формы заказа и будущей корзины.
 * Номер с «скопировать» и кнопка остаются на случай, если Telegram не открылся или не подставил текст
 */
export default function OrderHandoff({ orderId }: { orderId: number }) {
  // Проверяем после гидратации, чтобы не разойтись с серверной разметкой
  const clipboardAvailable = useBrowserValue(hasClipboard, false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  // Браузер не дал открыть вкладку сам
  const [blocked, setBlocked] = useState(false);
  const canCopy = clipboardAvailable && !copyFailed;
  // Таймер автоперехода: клиент может нажать кнопку раньше, тогда вторая вкладка не нужна
  const redirectTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const timer = setTimeout(() => {
      // Без "noopener" в окне: с ним window.open всегда возвращает null и блокировку не отличить.
      // Связь со страницей рвём сами
      const tab = window.open(telegramOrderLink(orderId), "_blank");
      if (tab) {
        tab.opener = null;
        goals.telegramClick("handoff");
      } else setBlocked(true);
    }, TELEGRAM_REDIRECT_MS);
    redirectTimer.current = timer;
    return () => clearTimeout(timer);
  }, [orderId]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(orderId));
      setCopied(true);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <div className="order-handoff">
      {/* Этикетка с номером: Соня выводит его от руки, подчёркивает мазком и подписывает записку */}
      <div className="order-handoff-tag">
        <span>Номер заявки</span>
        <div>
          <span className={copied ? "order-handoff-number is-copied" : "order-handoff-number"}>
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
              onClick={() => void copy()}>
              {copied ? "скопировано" : "скопировать"}
            </Button>
          )}
        </div>
        <span
          className="order-handoff-status"
          role="status">
          {copied ? "Номер скопирован" : ""}
        </span>
        <p className="order-handoff-note">
          Уже не терпится взяться за кисть! <span>— Соня</span>
        </p>
      </div>

      <h3>{blocked ? "Открой Telegram" : "Открываю Telegram…"}</h3>
      {/* Полоска заполняется за те же 2 секунды: видно, что вкладка сейчас откроется сама */}
      {!blocked && (
        <span
          className="order-handoff-progress"
          style={{ animationDuration: `${TELEGRAM_REDIRECT_MS}ms` }}
          aria-hidden="true"
        />
      )}
      <p>Номер заявки уже в сообщении — просто отправь его, и обсудим детали, оплату и доставку.</p>
      <Button
        color="ink"
        size="lg"
        href={telegramOrderLink(orderId)}
        target="_blank"
        data-telegram-place="handoff"
        onClick={() => clearTimeout(redirectTimer.current)}
        iconStart={<Icon name="send" />}>
        Написать мне в Telegram
      </Button>
      <p className="order-handoff-fallback">
        Не открылось? Найди в Telegram <b>@{TELEGRAM_USERNAME}</b> и пришли номер заявки.
      </p>
    </div>
  );
}

"use client";

import {useEffect, useState} from "react";
import Button from "@/components/Button/Button";
import {TELEGRAM_USERNAME, telegramOrderLink} from "@/lib/contacts";
import {useBrowserValue} from "@/lib/useBrowserValue";
import "./OrderHandoff.css";

/** Буфер обмена есть только в secure context */
const hasClipboard = () => Boolean(navigator.clipboard);

/**
 * Что делать после заявки: не ждать ответа, а написать Соне в Telegram первым. Общий для формы заказа и будущей корзины.
 * Номер с «скопировать» показан всегда: Telegram подставляет текст из ссылки не во всех приложениях
 */
export default function OrderHandoff({orderId}: { orderId: number }) {
    // Проверяем после гидратации, чтобы не разойтись с серверной разметкой
    const clipboardAvailable = useBrowserValue(hasClipboard, false);
    const [copyFailed, setCopyFailed] = useState(false);
    const [copied, setCopied] = useState(false);
    const canCopy = clipboardAvailable && !copyFailed;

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
            {/* Стикер с номером, приклеенный на лист */}
            <div className="order-handoff-tag">
                <span>Номер заявки</span>
                <div>
                    <b>№{orderId}</b>
                    {canCopy && (
                        <Button color="paper" size="sm" onClick={() => void copy()}>
                            {copied ? "скопировано" : "скопировать"}
                        </Button>
                    )}
                </div>
                <span className="order-handoff-status" role="status">{copied ? "Номер скопирован" : ""}</span>
            </div>

            <h3>Не хочешь ждать?</h3>
            <p>
                Напиши мне сейчас: так мы быстрее обсудим детали, оплату и доставку.
                Номер заявки подставится в сообщение сам.
            </p>
            <Button color="blue" size="lg" href={telegramOrderLink(orderId)} target="_blank">
                Написать мне в Telegram
            </Button>
            <p className="order-handoff-fallback">
                Не открылось? Найди в Telegram <b>@{TELEGRAM_USERNAME}</b> и пришли номер заявки.
            </p>
        </div>
    );
}

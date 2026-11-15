"use client";

import {useEffect, useState} from "react";
import Button from "@/components/Button/Button";
import {TELEGRAM_USERNAME, telegramOrderLink} from "@/lib/contacts";
import {useBrowserValue} from "@/lib/useBrowserValue";
import "./OrderHandoff.css";

/** Буфер обмена есть только в secure context */
const hasClipboard = () => Boolean(navigator.clipboard);

/**
 * Что делать после заявки: написать Соне в Telegram с номером заказа. Общий для формы заказа и будущей корзины.
 * Номер с «Скопировать» показан всегда: Telegram подставляет текст из ссылки не во всех приложениях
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
            <Button color="blue" size="lg" href={telegramOrderLink(orderId)} target="_blank" iconEnd="→">
                Написать Соне в Telegram
            </Button>
            <div className="order-handoff-number">
                <span>Номер заказа</span>
                <b>{orderId}</b>
                {canCopy && (
                    <Button color="paper" size="sm" onClick={() => void copy()}>
                        {copied ? "скопировано" : "скопировать"}
                    </Button>
                )}
                <span className="order-handoff-status" role="status">{copied ? "Номер скопирован" : ""}</span>
            </div>
            <p>
                Не открылось? Найди в Telegram <b>@{TELEGRAM_USERNAME}</b> и пришли номер заказа.
            </p>
        </div>
    );
}

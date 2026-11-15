"use client";

import {useEffect, useState} from "react";
import Button from "@/components/Button/Button";
import {TELEGRAM_USERNAME, telegramOrderLink} from "@/lib/contacts";
import "./OrderHandoff.css";

/**
 * Что делать после заявки: написать Соне в Telegram с номером заказа. Общий для формы заказа и будущей корзины.
 * Номер с «Скопировать» показан всегда: Telegram подставляет текст из ссылки не во всех приложениях
 */
export default function OrderHandoff({orderId}: { orderId: number }) {
    // Буфер обмена есть только в secure context; проверяем после монтирования, чтобы не разойтись с серверной разметкой
    const [canCopy, setCanCopy] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        setCanCopy(Boolean(navigator.clipboard));
    }, []);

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
            setCanCopy(false);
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
                    <Button color="paper" size="sm" onClick={copy}>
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

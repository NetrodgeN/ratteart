"use client";

import {useEffect, useRef, useState} from "react";
import Icon from "@/components/Icon/Icon";
import "./BottomSheet.css";

/** Сколько пикселей протянуть за шапку, чтобы шторка раскрылась или закрылась */
const SWIPE = 30;
/** Движение пальца меньше этого — обычное нажатие, а не перетаскивание */
const TAP = 6;

/** Шторка, выезжающая снизу экрана.
    children видны сразу; more — дополнительные настройки: открываются, если потянуть шапку вверх
    или нажать на ручку. Потянуть вниз — свернуть, а из свёрнутой — закрыть */
export default function BottomSheet({open, title, onClose, children, more}: {
    open: boolean;
    title: string;
    onClose: () => void;
    children: React.ReactNode;
    more?: React.ReactNode;
}) {
    const [expanded, setExpanded] = useState(false);
    const [drag, setDrag] = useState(0);
    const startY = useRef<number | null>(null);
    const dragged = useRef(false);

    // Каждый раз открывается свёрнутой
    const [wasOpen, setWasOpen] = useState(open);
    if (open !== wasOpen) {
        setWasOpen(open);
        if (!open) setExpanded(false);
    }

    // Esc закрывает открытую шторку, где бы ни был фокус
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, onClose]);

    const onPointerDown = (event: React.PointerEvent) => {
        startY.current = event.clientY;
        dragged.current = false;
    };

    const onPointerMove = (event: React.PointerEvent) => {
        if (startY.current === null) return;
        const dy = event.clientY - startY.current;
        if (!dragged.current && Math.abs(dy) < TAP) return;
        // Захватываем палец только когда началось перетаскивание, иначе нажатия на кнопки в шапке не дойдут до них
        if (!dragged.current) event.currentTarget.setPointerCapture(event.pointerId);
        dragged.current = true;
        setDrag(dy);
    };

    const onPointerUp = () => {
        if (startY.current === null) return;
        startY.current = null;
        if (drag < -SWIPE && more) setExpanded(true);
        else if (drag > SWIPE) {
            if (expanded) setExpanded(false);
            else onClose();
        }
        setDrag(0);
    };

    const toggle = () => {
        // После перетаскивания браузер всё равно присылает click — его пропускаем
        if (dragged.current) {
            dragged.current = false;
            return;
        }
        setExpanded((value) => !value);
    };

    const className = [
        "bottom-sheet",
        open && "is-open",
        expanded && "is-expanded",
        drag !== 0 && "is-dragging",
    ].filter(Boolean).join(" ");

    return (
        <section
            className={className}
            aria-label={title}
            inert={!open}
            // Вверх шторка тянется чуть-чуть (просто отклик на жест), вниз — за пальцем
            style={drag ? {transform: `translateY(${Math.max(drag, -24)}px)`} : undefined}
        >
            <div
                className="bottom-sheet-header"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
            >
                {more ? (
                    <button type="button" className="bottom-sheet-handle" onClick={toggle} aria-expanded={expanded}
                            aria-label={expanded ? "Меньше настроек" : "Больше настроек"}/>
                ) : (
                    <span className="bottom-sheet-handle" aria-hidden="true"/>
                )}
                <div className="bottom-sheet-title-row">
                    <p className="bottom-sheet-title">{title}</p>
                    <button type="button" className="bottom-sheet-close" onClick={onClose} aria-label="Закрыть">
                        <Icon name="close"/>
                    </button>
                </div>
            </div>
            {children}
            {more && (
                <div className="bottom-sheet-more" inert={!expanded}>
                    <div className="bottom-sheet-more-inner">
                        <div className="bottom-sheet-more-content">{more}</div>
                    </div>
                </div>
            )}
        </section>
    );
}

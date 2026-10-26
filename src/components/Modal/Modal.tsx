"use client";

import {useEffect, useId, useRef} from "react";
import "./Modal.css";

/** Модальное окно на нативном <dialog>: фокус внутри, остальная страница недоступна.
    Закрывается только кнопками внутри (open = false): клик мимо окна и Esc его не закрывают */
export default function Modal({open, title, children, className}: {
    open: boolean;
    title: string;
    children: React.ReactNode;
    className?: string;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={ref}
            className={["modal", className].filter(Boolean).join(" ")}
            aria-labelledby={titleId}
            // Esc присылает cancel — отменяем, чтобы окно закрывалось только кнопками
            onCancel={(event) => event.preventDefault()}
        >
            <h2 id={titleId} className="modal-title">{title}</h2>
            {children}
        </dialog>
    );
}

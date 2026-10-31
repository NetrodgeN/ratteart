"use client";

import {useEffect, useRef, useState} from "react";
import Icon, {type IconName} from "@/components/Icon/Icon";
import "./ConstructorToolbar.css";

type Tool = {
    label: string;
    icon: IconName;
    onClick: () => void;
    disabled?: boolean;
    /** Кнопка-переключатель (открывает шторку) — подсвечена, пока включена */
    pressed?: boolean;
    /** Главное действие — выделено цветом */
    accent?: boolean;
};

/** Нижнее меню конструктора на телефоне: прижато к низу экрана поверх страницы */
export default function ConstructorToolbar({
    cameraOpen,
    onCamera,
    canTransform,
    onFlip,
    onRotate,
    onUpload,
    variantsOpen,
    onVariants,
    canOrder,
    onOrder,
}: {
    cameraOpen: boolean;
    onCamera: () => void;
    /** Зеркало и поворот работают с выбранной картинкой */
    canTransform: boolean;
    onFlip: () => void;
    onRotate: () => void;
    onUpload: () => void;
    variantsOpen: boolean;
    onVariants: () => void;
    canOrder: boolean;
    onOrder: () => void;
}) {
    const tools: Tool[] = [
        {label: "Вырез", icon: "camera", onClick: onCamera, pressed: cameraOpen},
        {label: "Зеркало", icon: "flip", onClick: onFlip, disabled: !canTransform},
        {label: "Поворот", icon: "rotate", onClick: onRotate, disabled: !canTransform},
        {label: "Фото", icon: "upload", onClick: onUpload},
        {label: "Варианты", icon: "sparkle", onClick: onVariants, pressed: variantsOpen},
        {label: "Заказать", icon: "arrowRight", onClick: onOrder, disabled: !canOrder, accent: true},
    ];

    // С какой стороны есть спрятанные кнопки — там край затухает, подсказывая, что панель листается
    const scrollRef = useRef<HTMLDivElement>(null);
    const [more, setMore] = useState({left: false, right: false});

    useEffect(() => {
        const scroller = scrollRef.current;
        if (!scroller) return;
        const update = () => {
            const left = scroller.scrollLeft > 1;
            const right = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1;
            setMore((current) => current.left === left && current.right === right ? current : {left, right});
        };
        update();
        const observer = new ResizeObserver(update);
        observer.observe(scroller);
        scroller.addEventListener("scroll", update, {passive: true});
        return () => {
            observer.disconnect();
            scroller.removeEventListener("scroll", update);
        };
    }, []);

    const scrollClassName = [
        "constructor-toolbar-scroll",
        more.left && "has-more-left",
        more.right && "has-more-right",
    ].filter(Boolean).join(" ");

    const renderTool = (tool: Tool) => (
        <button
            key={tool.label}
            type="button"
            className={tool.accent ? "constructor-toolbar-button is-accent" : "constructor-toolbar-button"}
            aria-pressed={tool.pressed}
            disabled={tool.disabled}
            onClick={tool.onClick}
        >
            <Icon name={tool.icon} size={22}/>
            {tool.label}
        </button>
    );

    // Последняя кнопка всегда видна справа; остальные, если не влезают, листаются по горизонтали
    return (
        <div className="constructor-toolbar" role="toolbar" aria-label="Инструменты конструктора">
            <div ref={scrollRef} className={scrollClassName}>{tools.slice(0, -1).map(renderTool)}</div>
            {renderTool(tools[tools.length - 1])}
        </div>
    );
}

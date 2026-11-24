"use client";

import {type RefObject, useLayoutEffect, useState} from "react";
import type {PhoneSize} from "@/lib/caseDesign";
import {PAD_PX, PAD_TOP_PX} from "./editorMetrics";

/** До замера (и в миниатюрах) — примерный масштаб */
const FALLBACK = 4;

/** Сколько пикселей экрана в одном миллиметре редактора — для ручек, обводок и примагничивания */
export function usePxPerMm(svgRef: RefObject<SVGSVGElement | null>, interactive: boolean, phone: PhoneSize) {
    const [box, setBox] = useState<{ width: number; height: number } | null>(null);

    // Замер до отрисовки: после перемонтирования (ConstructorLoader) ручки сразу нужного размера
    useLayoutEffect(() => {
        const svg = svgRef.current;
        if (!svg || !interactive) return;
        const measure = () => setBox({width: svg.clientWidth, height: svg.clientHeight});
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(svg);
        return () => observer.disconnect();
    }, [svgRef, interactive]);

    // Чехол вписан в <svg> за вычетом полей под ручки
    const fit = box && Math.min(
        (box.width - PAD_PX * 2) / phone.width,
        (box.height - PAD_TOP_PX - PAD_PX) / phone.height,
    );
    return fit && fit > 0 ? fit : FALLBACK;
}

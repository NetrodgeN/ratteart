"use client";

import {type RefObject, useEffect, useRef, useState} from "react";
import {
    type Guides,
    NO_GUIDES,
    pinchLayer,
    pinchStart,
    type Point,
    resizeAnchor,
} from "@/lib/canvasGeometry";
import type {Camera, CaseDesign, Layer} from "@/lib/caseDesign";
import {applyDrag, type Drag, type PointerDrag} from "./dragModes";
import {SNAP_PX} from "./editorMetrics";

/** selectedId для выделенного выреза под камеру */
export const CAMERA_ID = "camera";

type Options = {
    svgRef: RefObject<SVGSVGElement | null>;
    interactive: boolean;
    design: CaseDesign;
    selectedId: string | null;
    pxPerMm: number;
    onSelect?: (id: string | null) => void;
    onLayersChange?: (layers: Layer[]) => void;
    onCameraChange?: (camera: Camera) => void;
    onInteractionStart?: () => void;
};

/* Указатель на холсте: перетаскивание одним пальцем или мышью (режимы — dragModes.ts) и щипок двумя пальцами.
   Возвращает обработчики для <svg>, функции начала перетаскивания для ручек и направляющие примагничивания. */
export function useCanvasGestures({
                                      svgRef,
                                      interactive,
                                      design,
                                      selectedId,
                                      pxPerMm,
                                      onSelect,
                                      onLayersChange,
                                      onCameraChange,
                                      onInteractionStart,
                                  }: Options) {
    const {layers} = design;
    const drag = useRef<Drag | null>(null);
    /** Пальцы (и мышь), нажатые на холсте: pointerId → точка в мм */
    const pointers = useRef(new Map<number, Point>());
    /** Палец, который ведёт обычное перетаскивание, — движения других пальцев его не сбивают */
    const dragPointer = useRef<number | null>(null);
    const [guides, setGuides] = useState<Guides>(NO_GUIDES);

    // iOS Safari: щипок по холсту не должен масштабировать страницу. touch-action: none (CaseCanvas.css)
    // Safari соблюдает не всегда, поэтому гасим и его собственные gesture-события
    useEffect(() => {
        const svg = svgRef.current;
        if (!svg || !interactive) return;
        const prevent = (event: Event) => event.preventDefault();
        const types = ["gesturestart", "gesturechange", "gestureend"];
        types.forEach((type) => svg.addEventListener(type, prevent));
        return () => types.forEach((type) => svg.removeEventListener(type, prevent));
    }, [svgRef, interactive]);

    const toSvgPoint = (event: React.PointerEvent): Point => {
        const matrix = svgRef.current!.getScreenCTM()!.inverse();
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
        return {x: point.x, y: point.y};
    };

    const changeLayer = (next: Layer) => onLayersChange?.(layers.map((layer) => layer.id === next.id ? next : layer));

    /** Первое движение перетаскивания запоминает шаг для «Отменить» */
    const markMoved = (current: Drag) => {
        if (current.moved) return;
        current.moved = true;
        onInteractionStart?.();
    };

    /** Нажатие на картинку, ручку или вырез: выделяем его и ведём перетаскивание этим указателем */
    const begin = (event: React.PointerEvent, id: string, make: (start: Point) => PointerDrag) => {
        if (!interactive || event.button !== 0) return;
        event.stopPropagation();
        onSelect?.(id);
        svgRef.current?.setPointerCapture(event.pointerId);
        dragPointer.current = event.pointerId;
        drag.current = make(toSvgPoint(event));
    };

    /** Начало перетаскивания — для ручек и областей захвата (EditorOverlay) */
    const start = {
        move: (event: React.PointerEvent, layer: Layer) =>
            begin(event, layer.id, (point) => ({mode: "move", start: point, layer, moved: false})),
        rotate: (event: React.PointerEvent, layer: Layer) =>
            begin(event, layer.id, (point) => ({mode: "rotate", start: point, layer, moved: false})),
        resize: (event: React.PointerEvent, layer: Layer, corner: Point) =>
            begin(event, layer.id, (point) => ({
                mode: "resize", start: point, layer, moved: false, corner, anchor: resizeAnchor(layer, corner),
            })),
        camera: (event: React.PointerEvent) =>
            begin(event, CAMERA_ID, (point) => ({mode: "camera", start: point, camera: design.camera, moved: false})),
    };

    /** Начать (или продолжить с другой парой пальцев) щипок от текущего положения первых двух пальцев */
    const startPinch = (layer: Layer, moved: boolean) => {
        const [a, b] = [...pointers.current.values()];
        const pinch = pinchStart(a, b);
        drag.current = {mode: "pinch", start: pinch.mid, layer, moved, pinch};
        dragPointer.current = null;
        setGuides(NO_GUIDES);
    };

    const endDrag = () => {
        drag.current = null;
        dragPointer.current = null;
        setGuides(NO_GUIDES);
    };

    // Захват на всём холсте раньше обработчиков картинок и ручек: второй палец начинает щипок
    const onPointerDownCapture = (event: React.PointerEvent) => {
        // Первое касание новой серии: забываем пальцы, чей pointerup потерялся (iOS при системных жестах)
        if (event.isPrimary) pointers.current.clear();
        pointers.current.set(event.pointerId, toSvgPoint(event));
        if (pointers.current.size < 2) return;
        // Следующие пальцы не начинают своё перетаскивание и не снимают выделение
        event.stopPropagation();
        if (pointers.current.size > 2) return;
        const current = drag.current;
        const id = current && current.mode !== "camera" ? current.layer.id : selectedId;
        const layer = layers.find((item) => item.id === id);
        if (!layer) return;
        svgRef.current?.setPointerCapture(event.pointerId);
        onSelect?.(layer.id);
        startPinch(layer, current?.moved ?? false);
    };

    const onPointerMove = (event: React.PointerEvent) => {
        if (pointers.current.has(event.pointerId)) pointers.current.set(event.pointerId, toSvgPoint(event));
        const current = drag.current;
        if (!current) return;
        if (current.mode === "pinch") {
            const [a, b] = [...pointers.current.values()];
            if (!b) return;
            markMoved(current);
            changeLayer(pinchLayer(current.layer, current.pinch, a, b));
            return;
        }
        if (dragPointer.current !== null && event.pointerId !== dragPointer.current) return;
        markMoved(current);
        const result = applyDrag(current, toSvgPoint(event), {
            phone: design.phone, snap: SNAP_PX / pxPerMm, shift: event.shiftKey,
        });
        setGuides(result.guides);
        if ("camera" in result) onCameraChange?.(result.camera);
        else changeLayer(result.layer);
    };

    // pointerup и pointercancel (iOS присылает cancel, когда жест забирает система)
    const onPointerEnd = (event: React.PointerEvent) => {
        pointers.current.delete(event.pointerId);
        const current = drag.current;
        if (current?.mode !== "pinch") {
            if (dragPointer.current === null || event.pointerId === dragPointer.current) endDrag();
            return;
        }
        const layer = layers.find((item) => item.id === current.layer.id);
        const rest = [...pointers.current.entries()];
        if (layer && rest.length >= 2) {
            startPinch(layer, current.moved);
        } else if (layer && rest.length === 1) {
            // Остался один палец — картинка едет дальше за ним, тем же шагом для «Отменить»
            const [id, point] = rest[0];
            drag.current = {mode: "move", start: point, layer, moved: current.moved};
            dragPointer.current = id;
        } else {
            endDrag();
        }
    };

    const svgHandlers = interactive ? {
        onPointerDownCapture,
        // Нажатие мимо картинок и выреза снимает выделение
        onPointerDown: () => onSelect?.(null),
        onPointerMove,
        onPointerUp: onPointerEnd,
        onPointerCancel: onPointerEnd,
    } : {};

    return {guides, start, svgHandlers};
}

export type CanvasDragStart = ReturnType<typeof useCanvasGestures>["start"];

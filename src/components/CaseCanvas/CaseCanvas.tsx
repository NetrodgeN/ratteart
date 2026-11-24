"use client";

import {useId, useImperativeHandle, useRef} from "react";
import type {Camera, CaseDesign, Layer} from "@/lib/caseDesign";
import {NO_EXPORT} from "@/lib/exportCasePng";
import CaseArt from "./CaseArt";
import EditorOverlay from "./EditorOverlay";
import {PAD_PX, PAD_TOP_PX} from "./editorMetrics";
import LayerImage, {layerTransform} from "./LayerImage";
import {CAMERA_ID, useCanvasGestures} from "./useCanvasGestures";
import {usePxPerMm} from "./usePxPerMm";
import "./CaseCanvas.css";

/* Холст чехла на SVG. Единицы — миллиметры. Здесь только сборка частей:
   - CaseArt — сам чехол (то, что попадёт в PNG, см. src/lib/exportCasePng.ts);
   - EditorOverlay — ручки, рамки и области захвата;
   - useCanvasGestures — мышь и пальцы: картинки таскают, масштабируют за углы (Shift — без пропорций),
     вращают за верхнюю ручку (Shift — шаг 15°), двумя пальцами щипком; вырез под камеру тоже таскают.
     Режимы перетаскивания — dragModes.ts, геометрия — src/lib/canvasGeometry.ts.
   Без interactive — миниатюра: только чехол. */

export {CAMERA_ID};

type CaseCanvasProps = {
    design: CaseDesign;
    interactive?: boolean;
    selectedId?: string | null;
    onSelect?: (id: string | null) => void;
    /** Живое изменение слоёв во время перетаскивания */
    onLayersChange?: (layers: Layer[]) => void;
    /** Живое перемещение выреза под камеру */
    onCameraChange?: (camera: Camera) => void;
    /** Закреплённый вырез нельзя схватить: клик проходит к картинкам под ним */
    cameraLocked?: boolean;
    /** Вызывается один раз в начале каждого изменения мышью — чтобы сохранить шаг для «Отменить» */
    onInteractionStart?: () => void;
    svgRef?: React.Ref<SVGSVGElement>;
    className?: string;
};

export default function CaseCanvas({
                                       design,
                                       interactive = false,
                                       selectedId = null,
                                       onSelect,
                                       onLayersChange,
                                       onCameraChange,
                                       cameraLocked = false,
                                       onInteractionStart,
                                       svgRef,
                                       className,
                                   }: CaseCanvasProps) {
    const {phone, camera, layers} = design;
    const maskId = `case-mask-${useId().replace(/:/g, "")}`;
    const ownRef = useRef<SVGSVGElement>(null);
    const pxPerMm = usePxPerMm(ownRef, interactive, phone);
    const {guides, start, svgHandlers} = useCanvasGestures({
        svgRef: ownRef, interactive, design, selectedId, pxPerMm,
        onSelect, onLayersChange, onCameraChange, onInteractionStart,
    });

    // Родителю (скачать превью, заказ) отдаём тот же <svg>, не трогая его ref напрямую
    useImperativeHandle(svgRef, () => ownRef.current!, []);

    // В редакторе viewBox — ровно чехол: поля под ручки задаёт padding, вылезающие края картинки видно
    // благодаря overflow: visible. Раскладку делает браузер, поэтому уже HTML с сервера рисует чехол на месте.
    // Миниатюрам — 1 мм под обводку
    const pad = interactive ? 0 : 1;
    const viewBox = [-pad, -pad, phone.width + pad * 2, phone.height + pad * 2];
    const selected = interactive ? layers.find((layer) => layer.id === selectedId) : undefined;

    return (
        <svg
            ref={ownRef}
            className={["case-canvas", interactive && "is-interactive", className].filter(Boolean).join(" ")}
            viewBox={viewBox.join(" ")}
            style={interactive ? {padding: `${PAD_TOP_PX}px ${PAD_PX}px ${PAD_PX}px`} : undefined}
            {...svgHandlers}
            role="img"
            aria-label="Предпросмотр чехла"
        >
            {/* Призрак выделенной картинки под чехлом — видно, что обрезается краем */}
            {selected && (
                <g className={`${NO_EXPORT} case-ghost`} transform={layerTransform(selected)}>
                    <LayerImage layer={selected}/>
                </g>
            )}

            <CaseArt design={design} maskId={maskId} outlineWidth={interactive ? 1.95 / pxPerMm : .8}/>

            {interactive && (
                <EditorOverlay phone={phone} camera={camera} layers={layers} selected={selected}
                               cameraSelected={selectedId === CAMERA_ID} cameraLocked={cameraLocked}
                               guides={guides} pxPerMm={pxPerMm} start={start}/>
            )}
        </svg>
    );
}

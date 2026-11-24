"use client";

import {useId, useImperativeHandle, useRef} from "react";
import CaseArt from "@/components/CaseArt/CaseArt";
import LayerImage, {layerTransform} from "@/components/CaseArt/LayerImage";
import type {Camera, CaseDesign, Layer} from "@/lib/caseDesign";
import {NO_EXPORT} from "@/lib/exportCasePng";
import EditorOverlay from "./EditorOverlay";
import {PAD_PX, PAD_TOP_PX} from "./editorMetrics";
import {CAMERA_ID, useCanvasGestures} from "./useCanvasGestures";
import {usePxPerMm} from "./usePxPerMm";
import "./CaseEditor.css";

/* Редактор чехла на SVG (единицы — мм). Здесь только сборка частей:
   - CaseArt — сам чехол (то, что попадёт в PNG, см. src/lib/exportCasePng.ts);
   - EditorOverlay — ручки, рамки и области захвата;
   - useCanvasGestures — мышь и пальцы: картинки таскают, масштабируют за углы (Shift — без пропорций),
     вращают за верхнюю ручку (Shift — шаг 15°), двумя пальцами щипком; вырез под камеру тоже таскают.
     Режимы перетаскивания — dragModes.ts, геометрия — src/lib/canvasGeometry.ts.
   Миниатюра без редактора — CasePreview. */

export {CAMERA_ID};

type CaseEditorProps = {
    design: CaseDesign;
    /** id выделенной картинки или CAMERA_ID */
    selectedId: string | null;
    onSelect: (id: string | null) => void;
    /** Живое изменение слоёв во время перетаскивания */
    onLayersChange: (layers: Layer[]) => void;
    /** Живое перемещение выреза под камеру */
    onCameraChange: (camera: Camera) => void;
    /** Закреплённый вырез нельзя схватить: клик проходит к картинкам под ним */
    cameraLocked: boolean;
    /** Вызывается один раз в начале каждого изменения мышью — чтобы сохранить шаг для «Отменить» */
    onInteractionStart: () => void;
    svgRef?: React.Ref<SVGSVGElement>;
    className?: string;
};

export default function CaseEditor({
                                       design,
                                       selectedId,
                                       onSelect,
                                       onLayersChange,
                                       onCameraChange,
                                       cameraLocked,
                                       onInteractionStart,
                                       svgRef,
                                       className,
                                   }: CaseEditorProps) {
    const {phone, camera, layers} = design;
    const maskId = `case-mask-${useId().replace(/:/g, "")}`;
    const ownRef = useRef<SVGSVGElement>(null);
    const pxPerMm = usePxPerMm(ownRef, phone);
    const {guides, start, svgHandlers} = useCanvasGestures({
        svgRef: ownRef, design, selectedId, pxPerMm,
        onSelect, onLayersChange, onCameraChange, onInteractionStart,
    });

    // Родителю (скачать превью) отдаём тот же <svg>: свой ref нужен жестам и замеру
    useImperativeHandle(svgRef, () => ownRef.current!, []);

    const selected = layers.find((layer) => layer.id === selectedId);

    return (
        // viewBox — ровно чехол: поля под ручки задаёт padding, вылезающие края картинки видно благодаря
        // overflow: visible. Раскладку делает браузер, поэтому уже HTML с сервера рисует чехол на месте
        <svg
            ref={ownRef}
            className={["case-canvas is-interactive", className].filter(Boolean).join(" ")}
            viewBox={`0 0 ${phone.width} ${phone.height}`}
            style={{padding: `${PAD_TOP_PX}px ${PAD_PX}px ${PAD_PX}px`}}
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

            {/* Контур — 1.95 px на экране при любом масштабе */}
            <CaseArt design={design} maskId={maskId} outlineWidth={1.95 / pxPerMm}/>

            <EditorOverlay phone={phone} camera={camera} layers={layers} selected={selected}
                           cameraSelected={selectedId === CAMERA_ID} cameraLocked={cameraLocked}
                           guides={guides} pxPerMm={pxPerMm} start={start}/>
        </svg>
    );
}

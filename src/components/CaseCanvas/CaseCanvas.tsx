"use client";

import {useEffect, useId, useRef, useState} from "react";
import {type Camera, type CaseDesign, clampCamera, frameOf, type Layer} from "@/lib/caseDesign";
import "./CaseCanvas.css";

/* Холст чехла на SVG. Единицы — миллиметры.
   В интерактивном режиме картинки можно таскать, масштабировать за углы (Shift — без сохранения пропорций)
   и вращать за верхнюю ручку (Shift — шаг 15°), как в Excalidraw. Вырез под камеру тоже можно таскать.
   На телефоне выбранную картинку двумя пальцами масштабируют, вращают и двигают (щипок). */

/** selectedId для выделенного выреза под камеру */
export const CAMERA_ID = "camera";

type Point = { x: number; y: number };

type Drag =
    | { mode: "move"; start: Point; layer: Layer; moved: boolean }
    | { mode: "resize"; start: Point; layer: Layer; moved: boolean; corner: Point; fixed: Point }
    | { mode: "rotate"; start: Point; layer: Layer; moved: boolean }
    | { mode: "camera"; start: Point; camera: Camera; moved: boolean }
    /** Два пальца: start — середина между ними, distance и angle — расстояние и угол линии между пальцами */
    | { mode: "pinch"; start: Point; layer: Layer; moved: boolean; distance: number; angle: number };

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

/** Размер ручек в пикселях экрана */
const HANDLE_PX = 10;
const ROTATE_OFFSET_PX = 26;
/** Поля вокруг чехла в редакторе: сверху над картинкой во весь чехол помещается ручка поворота,
    снизу и по бокам — угловые ручки */
const PAD_TOP_PX = ROTATE_OFFSET_PX + HANDLE_PX + 6;
const PAD_PX = HANDLE_PX + 10;
const SNAP_PX = 6;
/** Бортик вокруг выреза под камеру, мм */
const CAMERA_RIM = 1.2;
const MIN_LAYER_SIZE = 5;
/** Щипком поворот притягивается к 0°/90°/180°/270°, если до них меньше стольких градусов */
const PINCH_SNAP_DEG = 6;

const rad = (deg: number) => deg * Math.PI / 180;

function rotate(point: Point, deg: number): Point {
    const cos = Math.cos(rad(deg));
    const sin = Math.sin(rad(deg));
    return {x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos};
}

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const angleDeg = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
const middle = (a: Point, b: Point): Point => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});

const layerTransform = (layer: Layer) => `translate(${layer.cx} ${layer.cy}) rotate(${layer.rotation})`;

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
    const frame = frameOf(phone);
    const uid = useId().replace(/:/g, "");
    const ownRef = useRef<SVGSVGElement>(null);
    const drag = useRef<Drag | null>(null);
    /** Пальцы (и мышь), нажатые на холсте: pointerId → точка в мм */
    const pointers = useRef(new Map<number, Point>());
    /** Палец, который ведёт обычное перетаскивание, — движения других пальцев его не сбивают */
    const dragPointer = useRef<number | null>(null);
    /** Размер редактора на экране, px */
    const [box, setBox] = useState<{ width: number; height: number } | null>(null);
    const [guides, setGuides] = useState<{ x: boolean; y: boolean }>({x: false, y: false});

    useEffect(() => {
        const svg = ownRef.current;
        if (!svg || !interactive) return;
        const observer = new ResizeObserver(([entry]) =>
            setBox({width: entry.contentRect.width, height: entry.contentRect.height}));
        observer.observe(svg);
        return () => observer.disconnect();
    }, [interactive]);

    // iOS Safari: щипок по холсту не должен масштабировать страницу. touch-action: none (CaseCanvas.css)
    // Safari соблюдает не всегда, поэтому гасим и его собственные gesture-события
    useEffect(() => {
        const svg = ownRef.current;
        if (!svg || !interactive) return;
        const prevent = (event: Event) => event.preventDefault();
        const types = ["gesturestart", "gesturechange", "gestureend"];
        types.forEach((type) => svg.addEventListener(type, prevent));
        return () => types.forEach((type) => svg.removeEventListener(type, prevent));
    }, [interactive]);

    // Сколько пикселей экрана в одном миллиметре: чехол максимально крупный, по краям — поля под ручки.
    // viewBox повторяет пропорции редактора, поэтому пустых полос по бокам нет и вылезающие края картинки видно
    const fitScale = box && Math.min(
        (box.width - PAD_PX * 2) / phone.width,
        (box.height - PAD_TOP_PX - PAD_PX) / phone.height,
    );
    let viewBox: number[];
    let pxPerMm = 4;
    if (interactive && box && fitScale && fitScale > 0) {
        pxPerMm = fitScale;
        const width = box.width / fitScale;
        const height = box.height / fitScale;
        // Свободное по высоте место делим поровну сверх полей
        const top = PAD_TOP_PX + (box.height - PAD_TOP_PX - PAD_PX - phone.height * fitScale) / 2;
        viewBox = [(phone.width - width) / 2, -top / fitScale, width, height];
    } else {
        // Миниатюры и первый кадр до замера
        const pad = interactive ? Math.max(phone.width, phone.height) * .14 : 1;
        viewBox = [-pad, -pad, phone.width + pad * 2, phone.height + pad * 2];
    }

    const setRefs = (node: SVGSVGElement | null) => {
        ownRef.current = node;
        if (typeof svgRef === "function") svgRef(node);
        else if (svgRef) svgRef.current = node;
    };

    const toSvgPoint = (event: React.PointerEvent): Point => {
        const svg = ownRef.current!;
        const matrix = svg.getScreenCTM()!.inverse();
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
        return {x: point.x, y: point.y};
    };

    const startCameraDrag = (event: React.PointerEvent) => {
        if (!interactive || event.button !== 0) return;
        event.stopPropagation();
        onSelect?.(CAMERA_ID);
        ownRef.current?.setPointerCapture(event.pointerId);
        dragPointer.current = event.pointerId;
        drag.current = {mode: "camera", start: toSvgPoint(event), camera, moved: false};
    };

    const startDrag = (event: React.PointerEvent, layer: Layer, mode: Exclude<Drag["mode"], "camera">, corner?: Point) => {
        if (!interactive || event.button !== 0) return;
        event.stopPropagation();
        onSelect?.(layer.id);
        ownRef.current?.setPointerCapture(event.pointerId);
        dragPointer.current = event.pointerId;
        const start = toSvgPoint(event);
        if (mode === "resize" && corner) {
            const fixedLocal = {x: -corner.x * layer.width / 2, y: -corner.y * layer.height / 2};
            const fixedOffset = rotate(fixedLocal, layer.rotation);
            drag.current = {
                mode, start, layer, corner, moved: false,
                fixed: {x: layer.cx + fixedOffset.x, y: layer.cy + fixedOffset.y},
            };
        } else {
            drag.current = {mode: mode as "move" | "rotate", start, layer, moved: false};
        }
    };

    /* --- Щипок двумя пальцами --- */

    /** Начать (или продолжить с другой парой пальцев) щипок от текущего положения первых двух пальцев */
    const startPinch = (layer: Layer, moved: boolean) => {
        const [a, b] = [...pointers.current.values()];
        drag.current = {
            mode: "pinch", start: middle(a, b), layer, moved,
            distance: Math.max(distance(a, b), .1), angle: angleDeg(a, b),
        };
        dragPointer.current = null;
        setGuides({x: false, y: false});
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
        ownRef.current?.setPointerCapture(event.pointerId);
        onSelect?.(layer.id);
        startPinch(layer, current?.moved ?? false);
    };

    const movePinch = (current: Extract<Drag, { mode: "pinch" }>) => {
        const [a, b] = [...pointers.current.values()];
        if (!b) return;
        if (!current.moved) {
            current.moved = true;
            onInteractionStart?.();
        }
        const base = current.layer;
        const minScale = MIN_LAYER_SIZE / Math.min(base.width, base.height);
        const scale = Math.max(distance(a, b) / current.distance, minScale);
        let turn = angleDeg(a, b) - current.angle;
        let rotation = (((base.rotation + turn) % 360) + 360) % 360;
        // На телефоне нет Shift — вместо шага 15° притягиваем к прямым углам
        const straight = Math.round(rotation / 90) * 90;
        if (Math.abs(rotation - straight) < PINCH_SNAP_DEG) {
            turn += straight - rotation;
            rotation = straight % 360;
        }
        // Точка картинки под пальцами остаётся под ними: центр поворачивается и масштабируется вокруг середины между пальцами
        const mid = middle(a, b);
        const offset = rotate({x: base.cx - current.start.x, y: base.cy - current.start.y}, turn);
        const next: Layer = {
            ...base,
            width: base.width * scale,
            height: base.height * scale,
            rotation,
            cx: mid.x + offset.x * scale,
            cy: mid.y + offset.y * scale,
        };
        onLayersChange?.(layers.map((layer) => layer.id === next.id ? next : layer));
    };

    const onPointerMove = (event: React.PointerEvent) => {
        if (pointers.current.has(event.pointerId)) pointers.current.set(event.pointerId, toSvgPoint(event));
        const current = drag.current;
        if (!current) return;
        if (current.mode === "pinch") {
            movePinch(current);
            return;
        }
        if (dragPointer.current !== null && event.pointerId !== dragPointer.current) return;
        const point = toSvgPoint(event);
        if (!current.moved) {
            current.moved = true;
            onInteractionStart?.();
        }
        if (current.mode === "camera") {
            const base = current.camera;
            let x = base.x + point.x - current.start.x;
            const y = base.y + point.y - current.start.y;
            // Примагничиваем центр выреза к вертикальной оси чехла
            const snapX = Math.abs(x + base.width / 2 - phone.width / 2) < SNAP_PX / pxPerMm;
            if (snapX) x = phone.width / 2 - base.width / 2;
            setGuides({x: snapX, y: false});
            onCameraChange?.(clampCamera({...base, x, y}, phone));
            return;
        }

        const base = current.layer;
        let next: Layer = base;

        if (current.mode === "move") {
            let cx = base.cx + point.x - current.start.x;
            let cy = base.cy + point.y - current.start.y;
            // Примагничиваем центр картинки к центру чехла
            const snap = SNAP_PX / pxPerMm;
            const snapX = Math.abs(cx - phone.width / 2) < snap;
            const snapY = Math.abs(cy - phone.height / 2) < snap;
            if (snapX) cx = phone.width / 2;
            if (snapY) cy = phone.height / 2;
            setGuides({x: snapX, y: snapY});
            next = {...base, cx, cy};
        }

        if (current.mode === "rotate") {
            let angle = Math.atan2(point.y - base.cy, point.x - base.cx) * 180 / Math.PI + 90;
            if (event.shiftKey) angle = Math.round(angle / 15) * 15;
            next = {...base, rotation: ((angle % 360) + 360) % 360};
        }

        if (current.mode === "resize") {
            const {corner, fixed} = current;
            const local = rotate({x: point.x - fixed.x, y: point.y - fixed.y}, -base.rotation);
            let width: number;
            let height: number;
            if (event.shiftKey) {
                width = Math.max(MIN_LAYER_SIZE, corner.x * local.x);
                height = Math.max(MIN_LAYER_SIZE, corner.y * local.y);
            } else {
                // Проецируем курсор на диагональ — пропорции сохраняются
                const diag = {x: corner.x * base.width, y: corner.y * base.height};
                const scale = (local.x * diag.x + local.y * diag.y) / (diag.x ** 2 + diag.y ** 2);
                const minScale = MIN_LAYER_SIZE / Math.min(base.width, base.height);
                width = base.width * Math.max(scale, minScale);
                height = base.height * Math.max(scale, minScale);
            }
            const offset = rotate({x: corner.x * width / 2, y: corner.y * height / 2}, base.rotation);
            next = {...base, width, height, cx: fixed.x + offset.x, cy: fixed.y + offset.y};
        }

        onLayersChange?.(layers.map((layer) => layer.id === next.id ? next : layer));
    };

    const endDrag = () => {
        drag.current = null;
        dragPointer.current = null;
        setGuides({x: false, y: false});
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

    const selected = interactive ? layers.find((layer) => layer.id === selectedId) : undefined;
    const handle = HANDLE_PX / pxPerMm;
    const stroke = 1.5 / pxPerMm;

    return (
        <svg
            ref={setRefs}
            className={["case-canvas", interactive && "is-interactive", className].filter(Boolean).join(" ")}
            viewBox={viewBox.join(" ")}
            onPointerDownCapture={interactive ? onPointerDownCapture : undefined}
            onPointerDown={interactive ? () => onSelect?.(null) : undefined}
            onPointerMove={interactive ? onPointerMove : undefined}
            onPointerUp={interactive ? onPointerEnd : undefined}
            onPointerCancel={interactive ? onPointerEnd : undefined}
            role="img"
            aria-label="Предпросмотр чехла"
        >
            <defs>
                {/* Белое — где картинку видно: чехол минус вырез под камеру с бортиком */}
                <mask id={`case-mask-${uid}`} maskUnits="userSpaceOnUse"
                      x={viewBox[0]} y={viewBox[1]} width={viewBox[2]} height={viewBox[3]}>
                    <rect x={frame} y={frame} width={phone.width - frame * 2} height={phone.height - frame * 2}
                          rx={Math.max(phone.radius - frame, 0)} fill="#fff"/>
                    <CameraRect camera={camera} grow={CAMERA_RIM} fill="#000"/>
                </mask>
            </defs>

            {/* Призрак выделенной картинки — видно, что обрезается краем чехла */}
            {selected && (
                <g className="no-export case-ghost" transform={layerTransform(selected)}>
                    <LayerImage layer={selected}/>
                </g>
            )}

            <rect className="case-base" width={phone.width} height={phone.height} rx={phone.radius}/>

            <g mask={`url(#case-mask-${uid})`}>
                {layers.map((layer) => (
                    <g key={layer.id} transform={layerTransform(layer)}>
                        <LayerImage layer={layer}/>
                    </g>
                ))}
            </g>

            {/* Рамка (бортик) по краю чехла */}
            {frame > 0 && (
                <rect className="case-frame" x={frame / 2} y={frame / 2} width={phone.width - frame}
                      height={phone.height - frame} rx={Math.max(phone.radius - frame / 2, 0)} strokeWidth={frame}/>
            )}

            <CameraBlock camera={camera}/>

            <rect className="case-outline" width={phone.width} height={phone.height} rx={phone.radius}
                  strokeWidth={interactive ? stroke * 1.3 : .8}/>

            {interactive && (
                <g className="no-export">
                    {guides.x && <line className="case-guide" x1={phone.width / 2} x2={phone.width / 2} y1={0}
                                       y2={phone.height} strokeWidth={stroke}/>}
                    {guides.y && <line className="case-guide" y1={phone.height / 2} y2={phone.height / 2} x1={0}
                                       x2={phone.width} strokeWidth={stroke}/>}

                    {/* Невидимые области для захвата картинок: верхняя картинка — последняя */}
                    {layers.map((layer) => (
                        <rect
                            key={layer.id}
                            className="layer-hit"
                            transform={layerTransform(layer)}
                            x={-layer.width / 2}
                            y={-layer.height / 2}
                            width={layer.width}
                            height={layer.height}
                            onPointerDown={(event) => startDrag(event, layer, "move")}
                        />
                    ))}

                    {/* Вырез поверх картинок — его можно схватить даже на картинке */}
                    {!cameraLocked && (
                        <CameraRect camera={camera} grow={CAMERA_RIM} className="camera-hit"
                                    onPointerDown={startCameraDrag}/>
                    )}
                    {selectedId === CAMERA_ID && !cameraLocked && (
                        <CameraRect camera={camera} grow={CAMERA_RIM + 4 / pxPerMm} className="selection-box"
                                    strokeWidth={stroke} strokeDasharray={`${stroke * 4} ${stroke * 3}`}/>
                    )}

                    {selected && (
                        <g transform={layerTransform(selected)}>
                            <rect className="selection-box" x={-selected.width / 2} y={-selected.height / 2}
                                  width={selected.width} height={selected.height} strokeWidth={stroke}
                                  strokeDasharray={`${stroke * 4} ${stroke * 3}`}/>
                            <line className="selection-box" x1={0} x2={0} y1={-selected.height / 2}
                                  y2={-selected.height / 2 - ROTATE_OFFSET_PX / pxPerMm} strokeWidth={stroke}/>
                            <circle
                                className="handle handle-rotate"
                                cx={0}
                                cy={-selected.height / 2 - ROTATE_OFFSET_PX / pxPerMm}
                                r={handle * .6}
                                strokeWidth={stroke}
                                onPointerDown={(event) => startDrag(event, selected, "rotate")}
                            />
                            {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => (
                                <rect
                                    key={`${x}${y}`}
                                    className={`handle ${x === y ? "handle-nwse" : "handle-nesw"}`}
                                    x={x * selected.width / 2 - handle / 2}
                                    y={y * selected.height / 2 - handle / 2}
                                    width={handle}
                                    height={handle}
                                    rx={handle * .2}
                                    strokeWidth={stroke}
                                    onPointerDown={(event) => startDrag(event, selected, "resize", {x, y})}
                                />
                            ))}
                        </g>
                    )}
                </g>
            )}
        </svg>
    );
}

function LayerImage({layer}: { layer: Layer }) {
    return (
        <image
            href={layer.src}
            x={-layer.width / 2}
            y={-layer.height / 2}
            width={layer.width}
            height={layer.height}
            preserveAspectRatio="none"
            transform={layer.flipX ? "scale(-1 1)" : undefined}
        />
    );
}

function CameraRect({camera, grow = 0, ...props}: { camera: Camera; grow?: number } & React.SVGProps<SVGRectElement>) {
    return (
        <rect
            x={camera.x - grow}
            y={camera.y - grow}
            width={camera.width + grow * 2}
            height={camera.height + grow * 2}
            rx={camera.radius + grow}
            {...props}
        />
    );
}

/** Вырез под камеру: бортик, тёмный блок и объективы */
function CameraBlock({camera}: { camera: Camera }) {
    const {x, y, width, height, shape} = camera;
    const min = Math.min(width, height);
    let lenses: { cx: number; cy: number; r: number }[];

    if (shape === "plateau") {
        // Треугольник объективов слева, как у iPhone 17 Pro
        const r = height * .2;
        lenses = [
            {cx: x + height * .3, cy: y + height * .28, r},
            {cx: x + height * .3, cy: y + height * .72, r},
            {cx: x + height * .72, cy: y + height * .5, r},
        ];
    } else if (shape === "circle") {
        lenses = [{cx: x + width / 2, cy: y + height / 2, r: min * .3}];
    } else if (shape === "bar" || (shape !== "square" && width > height)) {
        const r = height * .3;
        lenses = [.25, .5, .75].map((k) => ({cx: x + width * k, cy: y + height / 2, r}));
    } else if (shape === "pill") {
        const r = width * .32;
        lenses = [.2, .5, .8].map((k) => ({cx: x + width / 2, cy: y + height * k, r}));
    } else {
        const r = min * .2;
        lenses = [
            {cx: x + width * .3, cy: y + height * .28, r},
            {cx: x + width * .3, cy: y + height * .72, r},
            {cx: x + width * .72, cy: y + height * .5, r},
        ];
    }

    return (
        <g className="case-camera-block">
            <CameraRect camera={camera} grow={CAMERA_RIM} className="camera-rim"/>
            <CameraRect camera={camera} className="camera-hole"/>
            {lenses.map((lens, index) => (
                <g key={index}>
                    <circle className="camera-lens" cx={lens.cx} cy={lens.cy} r={lens.r}/>
                    <circle className="camera-glass" cx={lens.cx} cy={lens.cy} r={lens.r * .45}/>
                    <circle className="camera-glint" cx={lens.cx - lens.r * .25} cy={lens.cy - lens.r * .25}
                            r={lens.r * .12}/>
                </g>
            ))}
        </g>
    );
}

/** Рендерит чехол из SVG-холста в PNG (без ручек и полей) и отдаёт Blob */
export async function exportCasePng(svg: SVGSVGElement, design: CaseDesign, pxPerMm = 10): Promise<Blob> {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.querySelectorAll(".no-export").forEach((node) => node.remove());
    const width = Math.round(design.phone.width * pxPerMm);
    const height = Math.round(design.phone.height * pxPerMm);
    clone.setAttribute("viewBox", `0 0 ${design.phone.width} ${design.phone.height}`);
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(height));
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    // Стили из CSS в отдельный файл не попадут — переносим нужные прямо в атрибуты
    clone.querySelectorAll<SVGElement>(".case-base, .case-outline, .case-frame, .camera-rim, .camera-hole, .camera-lens, .camera-glass, .camera-glint")
        .forEach((node) => {
            const original = svg.querySelector(`.${node.getAttribute("class")?.split(" ")[0]}`);
            if (!original) return;
            const style = getComputedStyle(original);
            node.setAttribute("fill", style.fill);
            node.setAttribute("stroke", style.stroke);
            if (!node.hasAttribute("stroke-width")) node.setAttribute("stroke-width", style.strokeWidth);
        });

    const markup = new XMLSerializer().serializeToString(clone);
    const url = URL.createObjectURL(new Blob([markup], {type: "image/svg+xml"}));
    try {
        const image = new Image();
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            image.src = url;
        });
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
        return await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Не удалось сохранить PNG")), "image/png"));
    } finally {
        URL.revokeObjectURL(url);
    }
}

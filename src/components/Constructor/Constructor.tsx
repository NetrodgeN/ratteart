"use client";

import {useRouter} from "next/navigation";
import {useCallback, useEffect, useRef, useState} from "react";
import Button from "@/components/Button/Button";
import CaseCanvas, {CAMERA_ID, exportCasePng} from "@/components/CaseCanvas/CaseCanvas";
import Icon, {type IconName} from "@/components/Icon/Icon";
import Mascot from "@/components/Mascot/Mascot";
import NumberField from "@/components/NumberField/NumberField";
import RangeField from "@/components/RangeField/RangeField";
import StepCard from "@/components/StepCard/StepCard";
import {
    ACCEPTED_TYPES,
    cameraLimits,
    cameraPreset,
    cameraShapes,
    type CameraShape,
    type CaseDesign,
    clampCamera,
    coverLayer,
    defaultDesign,
    FRAME_LIMITS,
    frameOf,
    type Layer,
    layerFromFile,
    loadVariants,
    MAX_VARIANTS,
    phonePresets,
    type PhoneSize,
    resizeCamera,
    saveOrderDesign,
    saveVariants,
    SIZE_LIMITS,
    validateImageFile,
    type Variant,
} from "@/lib/caseDesign";
import "./Constructor.css";

const CUSTOM = "custom";
const HISTORY_LIMIT = 50;

/** Переносит картинки на чехол другого размера, сохраняя их положение относительно краёв */
function fitLayers(layers: Layer[], from: PhoneSize, to: PhoneSize): Layer[] {
    const kx = to.width / from.width;
    const ky = to.height / from.height;
    const k = Math.max(kx, ky);
    return layers.map((layer) => ({
        ...layer,
        cx: layer.cx * kx,
        cy: layer.cy * ky,
        width: layer.width * k,
        height: layer.height * k,
    }));
}

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

export default function Constructor() {
    const router = useRouter();
    const [design, setDesign] = useState<CaseDesign>(defaultDesign);
    const [presetId, setPresetId] = useState(phonePresets[0].id);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [past, setPast] = useState<CaseDesign[]>([]);
    const [future, setFuture] = useState<CaseDesign[]>([]);
    const [variants, setVariants] = useState<Variant[]>([]);
    const [message, setMessage] = useState<string | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const {phone, camera, layers} = design;
    const selected = layers.find((layer) => layer.id === selectedId) ?? null;

    useEffect(() => setVariants(loadVariants()), []);

    /** Запомнить текущее состояние для «Отменить» */
    const remember = useCallback(() => {
        setPast((items) => [...items.slice(-HISTORY_LIMIT + 1), design]);
        setFuture([]);
    }, [design]);

    /** Изменение, которое можно отменить */
    const commit = useCallback((next: CaseDesign) => {
        remember();
        setDesign(next);
    }, [remember]);

    const undo = useCallback(() => {
        if (!past.length) return;
        setFuture((items) => [design, ...items]);
        setDesign(past[past.length - 1]);
        setPast((items) => items.slice(0, -1));
    }, [past, design]);

    const redo = useCallback(() => {
        if (!future.length) return;
        setPast((items) => [...items, design]);
        setDesign(future[0]);
        setFuture((items) => items.slice(1));
    }, [future, design]);

    const updateSelected = (change: (layer: Layer) => Layer) => {
        if (!selected) return;
        commit({...design, layers: layers.map((layer) => layer.id === selected.id ? change(layer) : layer)});
    };

    const removeLayer = useCallback((id: string) => {
        commit({...design, layers: design.layers.filter((layer) => layer.id !== id)});
        setSelectedId((current) => current === id ? null : current);
    }, [commit, design]);

    /* --- Шаг 1: размер телефона --- */

    const changePhone = (nextPhone: PhoneSize, nextPreset: string, shape: CameraShape = camera.shape) => {
        setPresetId(nextPreset);
        commit({
            phone: nextPhone,
            camera: cameraPreset(shape, nextPhone),
            layers: fitLayers(layers, phone, nextPhone),
        });
    };

    const choosePreset = (id: string) => {
        const preset = phonePresets.find((item) => item.id === id);
        if (!preset) return setPresetId(CUSTOM);
        // Плато бывает только у моделей, где оно задано; у остальных возвращаем обычный блок
        const shape = preset.camera ?? (camera.shape === "plateau" ? "square" : camera.shape);
        // Толщину рамки пользователь выбирает сам — пресет её не сбрасывает
        changePhone({...preset.size, frame: frameOf(phone)}, id, shape);
    };

    /** Плато прилегает к рамке, поэтому при смене её толщины пересчитываем вырез */
    const changeFrame = (frame: number) => {
        const nextPhone = {...phone, frame};
        setDesign({...design, phone: nextPhone, camera: camera.shape === "plateau" ? cameraPreset("plateau", nextPhone) : camera});
    };

    const changePhoneField = (field: keyof PhoneSize, value: number) => {
        changePhone({...phone, [field]: value}, CUSTOM);
    };

    /* --- Шаг 2: вырез под камеру --- */

    /** Живое изменение с ползунка; шаг для «Отменить» запоминает onStart */
    const changeCamera = (next: typeof camera) => {
        setDesign({...design, camera: clampCamera(next, phone)});
    };

    /* --- Шаг 3: загрузка картинок --- */

    const addFiles = useCallback(async (files: File[]) => {
        const images = files.filter((file) => file.type.startsWith("image/"));
        if (!images.length) return;
        const errors: string[] = [];
        const added: Layer[] = [];
        for (const file of images) {
            const error = validateImageFile(file);
            if (error) {
                errors.push(`${file.name}: ${error}`);
                continue;
            }
            try {
                added.push(await layerFromFile(file, design.phone));
            } catch {
                errors.push(`${file.name}: не удалось прочитать`);
            }
        }
        setMessage(errors.length ? errors.join(". ") : null);
        if (!added.length) return;
        commit({...design, layers: [...design.layers, ...added]});
        setSelectedId(added[added.length - 1].id);
    }, [commit, design]);

    const onDrop = (event: React.DragEvent) => {
        event.preventDefault();
        setDragOver(false);
        addFiles(Array.from(event.dataTransfer.files));
    };

    /* --- Клавиатура и вставка из буфера, как в графических редакторах --- */

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (isTyping(event.target)) return;
            const ctrl = event.ctrlKey || event.metaKey;
            const key = event.key.toLowerCase();
            if (ctrl && key === "z" && !event.shiftKey) {
                event.preventDefault();
                undo();
            } else if (ctrl && (key === "y" || (key === "z" && event.shiftKey))) {
                event.preventDefault();
                redo();
            } else if (selectedId && selectedId !== CAMERA_ID && (event.key === "Delete" || event.key === "Backspace")) {
                event.preventDefault();
                removeLayer(selectedId);
            } else if (selectedId && event.key === "Escape") {
                setSelectedId(null);
            } else if (selectedId && event.key.startsWith("Arrow")) {
                event.preventDefault();
                const step = event.shiftKey ? 5 : .5;
                const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
                const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
                if (selectedId === CAMERA_ID) {
                    const {camera} = design;
                    commit({...design, camera: clampCamera({...camera, x: camera.x + dx, y: camera.y + dy}, design.phone)});
                    return;
                }
                commit({
                    ...design,
                    layers: design.layers.map((layer) =>
                        layer.id === selectedId ? {...layer, cx: layer.cx + dx, cy: layer.cy + dy} : layer),
                });
            }
        };
        const onPaste = (event: ClipboardEvent) => {
            if (isTyping(event.target)) return;
            const files = Array.from(event.clipboardData?.files ?? []);
            if (files.length) {
                event.preventDefault();
                addFiles(files);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("paste", onPaste);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("paste", onPaste);
        };
    }, [undo, redo, removeLayer, selectedId, commit, design, addFiles]);

    /* --- Варианты и готовый макет --- */

    const variantsFull = variants.length >= MAX_VARIANTS;

    const saveVariant = () => {
        if (variantsFull) return;
        const next = [{id: crypto.randomUUID(), design}, ...variants];
        setVariants(next);
        setMessage(saveVariants(next) ? null : "Вариант сохранён только до перезагрузки страницы: картинки слишком большие для браузера");
    };

    const deleteVariant = (id: string) => {
        const next = variants.filter((variant) => variant.id !== id);
        setVariants(next);
        saveVariants(next);
    };

    const loadVariant = (variant: Variant) => {
        commit(variant.design);
        setSelectedId(null);
        setPresetId(phonePresets.find((item) =>
            item.size.width === variant.design.phone.width && item.size.height === variant.design.phone.height)?.id ?? CUSTOM);
    };

    const addToOrder = () => {
        if (saveOrderDesign(design)) router.push("/order");
        else setMessage("Не получилось сохранить макет: картинка слишком большая. Скачай превью и приложи его к заказу");
    };

    const downloadPreview = async () => {
        if (!svgRef.current) return;
        try {
            const blob = await exportCasePng(svgRef.current, design);
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "chehol-preview.png";
            link.click();
            URL.revokeObjectURL(url);
        } catch {
            setMessage("Не удалось сохранить превью");
        }
    };

    const tools: { label: string; icon: IconName; hint: string; action: (layer: Layer) => Layer }[] = [
        {label: "Зеркало", icon: "flip", hint: "Отразить по горизонтали", action: (layer) => ({...layer, flipX: !layer.flipX})},
        {label: "Поворот", icon: "rotate", hint: "Повернуть на 90°", action: (layer) => ({...layer, rotation: (layer.rotation + 90) % 360})},
    ];

    const limits = cameraLimits(phone);

    return (
        <div className="constructor">
            <div className="constructor-controls">
                <StepCard step={1} title="Размер телефона">
                    <label className="constructor-select">
                        <Icon name="phone" size={22}/>
                        <select value={presetId} onChange={(event) => choosePreset(event.target.value)}
                                aria-label="Модель телефона">
                            {phonePresets.map((preset) => (
                                <option key={preset.id} value={preset.id}>{preset.label}</option>
                            ))}
                            <option value={CUSTOM}>Свой размер</option>
                        </select>
                    </label>
                    <div className="constructor-fields">
                        <NumberField label="Ширина" value={phone.width} min={SIZE_LIMITS.min} max={SIZE_LIMITS.max}
                                     onChange={(value) => changePhoneField("width", value)}/>
                        <NumberField label="Высота" value={phone.height} min={SIZE_LIMITS.min} max={SIZE_LIMITS.max}
                                     onChange={(value) => changePhoneField("height", value)}/>
                        <NumberField label="Углы" value={phone.radius} min={0} max={30}
                                     onChange={(value) => changePhoneField("radius", value)}/>
                    </div>
                    <div className="constructor-ranges">
                        <RangeField label="Толщина рамки чехла" value={frameOf(phone)} min={FRAME_LIMITS.min}
                                    max={FRAME_LIMITS.max} onStart={remember}
                                    onChange={changeFrame}/>
                    </div>
                </StepCard>

                <StepCard step={2} title="Настрой вырез под камеру">
                    <div className="camera-shapes" role="radiogroup" aria-label="Форма выреза">
                        {cameraShapes.map(({shape, label}) => (
                            <button
                                key={shape}
                                type="button"
                                role="radio"
                                aria-checked={camera.shape === shape}
                                className={camera.shape === shape ? "camera-shape is-active" : "camera-shape"}
                                title={label}
                                aria-label={label}
                                onClick={() => commit({...design, camera: cameraPreset(shape, phone)})}
                            >
                                <CameraShapeIcon shape={shape}/>
                            </button>
                        ))}
                    </div>
                    <div className="constructor-ranges">
                        <RangeField label="Ширина" value={camera.width} min={limits.min} max={limits.maxWidth}
                                    onStart={remember}
                                    onChange={(width) => changeCamera(resizeCamera(camera, {width}))}/>
                        <RangeField label="Высота" value={camera.height} min={limits.min} max={limits.maxHeight}
                                    onStart={remember}
                                    onChange={(height) => changeCamera(resizeCamera(camera, {height}))}/>
                        <RangeField label="Углы" value={camera.radius} min={0}
                                    max={Math.min(camera.width, camera.height) / 2} onStart={remember}
                                    onChange={(radius) => changeCamera({...camera, radius})}/>
                    </div>
                </StepCard>

                <StepCard step={3} title="Загрузи изображение">
                    <Button color="purple" fullWidth iconStart={<Icon name="upload"/>}
                            onClick={() => fileRef.current?.click()}>
                        Выбрать файл
                    </Button>
                    <input
                        ref={fileRef}
                        type="file"
                        accept={ACCEPTED_TYPES.join(",")}
                        multiple
                        hidden
                        onChange={(event) => {
                            addFiles(Array.from(event.target.files ?? []));
                            event.target.value = "";
                        }}
                    />
                    <p className="constructor-hint">JPG, PNG, WEBP · до 10 МБ</p>
                    <div className="layer-thumbs">
                        {layers.length === 0 && <p className="constructor-hint">Можно перетащить файл на чехол или вставить Ctrl+V</p>}
                        {layers.map((layer) => (
                            <div key={layer.id} className={layer.id === selectedId ? "layer-thumb is-active" : "layer-thumb"}>
                                <button type="button" onClick={() => setSelectedId(layer.id)} aria-label={`Выбрать ${layer.name}`}>
                                    <img src={layer.src} alt=""/>
                                </button>
                                <button type="button" className="layer-thumb-remove" onClick={() => removeLayer(layer.id)}
                                        aria-label={`Удалить ${layer.name}`}>
                                    <Icon name="close"/>
                                </button>
                            </div>
                        ))}
                    </div>
                </StepCard>

                <StepCard step={4} title="Трансформируй">
                    <div className="transform-tools">
                        {tools.map((tool) => (
                            <button key={tool.label} type="button" className="transform-tool" title={tool.hint}
                                    disabled={!selected} onClick={() => updateSelected(tool.action)}>
                                <Icon name={tool.icon} size={22}/>
                                {tool.label}
                            </button>
                        ))}
                    </div>
                    <div className="transform-reset">
                        <Button color="blue" size="sm" iconStart={<Icon name="reset"/>} disabled={!selected}
                                onClick={() => updateSelected((layer) => coverLayer(layer, phone))}>
                            Сбросить
                        </Button>
                    </div>
                </StepCard>
            </div>

            <section
                className={dragOver ? "constructor-preview is-drag-over" : "constructor-preview"}
                aria-label="Предпросмотр"
                onDragOver={(event) => {
                    event.preventDefault();
                    setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
            >
                <div className="preview-bar">
                    <span className="preview-tag">Предпросмотр</span>
                    <div className="preview-actions">
                        <button type="button" onClick={undo} disabled={!past.length} aria-label="Отменить (Ctrl+Z)"
                                title="Отменить (Ctrl+Z)"><Icon name="undo"/></button>
                        <button type="button" onClick={redo} disabled={!future.length} aria-label="Повторить (Ctrl+Y)"
                                title="Повторить (Ctrl+Y)"><Icon name="redo"/></button>
                        <button type="button" onClick={() => selectedId && removeLayer(selectedId)} disabled={!selected}
                                aria-label="Удалить картинку (Delete)" title="Удалить картинку (Delete)">
                            <Icon name="trash"/>
                        </button>
                    </div>
                </div>
                <div className="preview-stage">
                    <CaseCanvas
                        design={design}
                        interactive
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        onLayersChange={(next) => setDesign((current) => ({...current, layers: next}))}
                        onCameraChange={(next) => setDesign((current) => ({...current, camera: next}))}
                        onInteractionStart={remember}
                        svgRef={svgRef}
                    />
                    {layers.length === 0 && (
                        <button type="button" className="preview-empty" onClick={() => fileRef.current?.click()}>
                            <Icon name="image" size={34}/>
                            Перетащи сюда картинку или нажми, чтобы выбрать
                        </button>
                    )}
                </div>
                <p className="preview-help">
                    Тяни картинку, меняй размер за углы, крути за верхнюю ручку. Вырез под камеру тоже можно двигать. Shift — точнее.
                </p>
                {message && <p className="constructor-message" role="alert">{message}</p>}
                <Mascot pose="sleeping" className="preview-peek"/>
            </section>

            <aside className="constructor-aside">
                <StepCard title={<><Icon name="sparkle"/> Варианты</>} className="variants">
                    <Button color="paper" size="sm" fullWidth iconStart={<Icon name="plus"/>} onClick={saveVariant}
                            disabled={!layers.length || variantsFull}>
                        Сохранить вариант
                    </Button>
                    {variantsFull && (
                        <p className="constructor-hint">
                            Можно сохранить не больше {MAX_VARIANTS} вариантов — удали один, чтобы добавить новый
                        </p>
                    )}
                    <div className="variants-list">
                        {variants.length === 0 && <p className="constructor-hint">Сохраняй удачные варианты, чтобы сравнить их</p>}
                        {variants.map((variant, index) => (
                            <div className="variant" key={variant.id}>
                                <button type="button" onClick={() => loadVariant(variant)}
                                        aria-label={`Открыть вариант ${variants.length - index}`}>
                                    <CaseCanvas design={variant.design}/>
                                </button>
                                <button type="button" className="layer-thumb-remove" onClick={() => deleteVariant(variant.id)}
                                        aria-label={`Удалить вариант ${variants.length - index}`}>
                                    <Icon name="close"/>
                                </button>
                            </div>
                        ))}
                    </div>
                </StepCard>

                <StepCard title="Готово?" className="ready">
                    <div className="ready-order">
                        <Mascot pose="star" className="ready-mascot"/>
                        <Button color="yellow" size="sm" iconEnd={<Icon name="arrowRight"/>} onClick={addToOrder}
                                disabled={!layers.length}>
                            Добавить в заказ
                        </Button>
                    </div>
                    <Button color="paper" size="sm" fullWidth iconStart={<Icon name="download"/>} onClick={downloadPreview}>
                        Скачать превью
                    </Button>
                    <p className="ready-note">
                        <Icon name="sparkle"/>
                        Понравился результат? Теперь можно оформить заказ и превратить идею в реальность!
                    </p>
                </StepCard>
            </aside>
        </div>
    );
}

/** Мини-схема телефона с вырезом нужной формы */
function CameraShapeIcon({shape}: { shape: CameraShape }) {
    return (
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <rect x="4" y="2" width="16" height="20" rx="4"/>
            {shape === "plateau" && <rect x="5.5" y="3.5" width="13" height="6.5" rx="2" fill="currentColor"/>}
            {shape === "square" && <rect x="6.5" y="4.5" width="7" height="7" rx="2" fill="currentColor"/>}
            {shape === "pill" && <rect x="6.5" y="4.5" width="3.5" height="9" rx="1.75" fill="currentColor"/>}
            {shape === "bar" && <rect x="6" y="6" width="12" height="3.5" rx="1.75" fill="currentColor"/>}
            {shape === "circle" && <circle cx="12" cy="8" r="3.5" fill="currentColor"/>}
        </svg>
    );
}

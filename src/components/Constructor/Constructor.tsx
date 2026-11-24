"use client";

import Image from "next/image";
import {useRouter} from "next/navigation";
import {useCallback, useEffect, useRef, useState} from "react";
import BottomSheet from "@/components/BottomSheet/BottomSheet";
import Button from "@/components/Button/Button";
import CameraLock from "@/components/CameraLock/CameraLock";
import CameraShapePicker from "@/components/CameraShapePicker/CameraShapePicker";
import CameraSizeFields from "@/components/CameraSizeFields/CameraSizeFields";
import CaseEditor, {CAMERA_ID} from "@/components/CaseEditor/CaseEditor";
import CasePreview from "@/components/CasePreview/CasePreview";
import ConstructorToolbar, {type ToolbarTool} from "@/components/ConstructorToolbar/ConstructorToolbar";
import ConstructorWelcome from "@/components/ConstructorWelcome/ConstructorWelcome";
import Icon from "@/components/Icon/Icon";
import LayerTransformField from "@/components/LayerTransformField/LayerTransformField";
import Mascot from "@/components/Mascot/Mascot";
import StepCard from "@/components/StepCard/StepCard";
import {
    ACCEPTED_TYPES,
    type Camera,
    type CaseDesign,
    cameraPreset,
    type CameraShape,
    clampCamera,
    createId,
    defaultDesign,
    flipLayer,
    type Layer,
    type LayerTransform,
    layerFromFile,
    MAX_LAYERS,
    MAX_VARIANTS,
    saveOrderDesign,
    saveVariants,
    validateImageFile,
    type Variant,
    variantsStore,
} from "@/lib/caseDesign";
import {constructorDraftStore} from "@/lib/constructorDraftStore";
import {exportCasePng} from "@/lib/exportCasePng";
import {useBrowserStore} from "@/lib/useBrowserStore";
import {useDesignHistory} from "@/lib/useDesignHistory";
import "./Constructor.css";

const layersLimitHint = MAX_LAYERS === 1
    ? "Можно загрузить только одну картинку — удали её, чтобы добавить другую"
    : `Можно загрузить не больше ${MAX_LAYERS} картинок — удали одну, чтобы добавить новую`;

/** Шторка на телефоне; масштаб и поворот на десктопе — панель над превью */
type Sheet = "camera" | "variants" | LayerTransform;

const isTyping = (target: EventTarget | null) =>
    target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** Задержка автосохранения: перетаскивание и ползунки меняют макет на каждый кадр */
const AUTOSAVE_DELAY = 500;

/** initialDesign — рабочий макет из браузера (читается только при монтировании, см. ConstructorLoader).
    loading — макет ещё читается: конструктор показан, но недоступен, чтобы загруженный макет не затёр действие клиента */
export default function Constructor({initialDesign, loading = false}: { initialDesign?: CaseDesign; loading?: boolean }) {
    const router = useRouter();
    const {design, setDesign, remember, commit, undo, redo, canUndo, canRedo} = useDesignHistory(() => initialDesign ?? defaultDesign());
    /** Приветствие — только для пустого конструктора: с макетом из заказа или прошлого визита оно мешает */
    const [welcome] = useState(() => !loading && !initialDesign?.layers.length);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const variants = useBrowserStore(variantsStore);
    const [message, setMessage] = useState<string | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [sheet, setSheet] = useState<Sheet | null>(null);
    /** Вырез под камеру закреплён: не двигается и не меняется, пока его не открепят */
    const [cameraLocked, setCameraLocked] = useState(false);
    const svgRef = useRef<SVGSVGElement>(null);
    const fileRef = useRef<HTMLInputElement>(null);

    const {phone, camera, layers} = design;
    const selected = layers.find((layer) => layer.id === selectedId) ?? null;
    const layersFull = layers.length >= MAX_LAYERS;
    /** Масштаб и поворот открыты, только пока выбрана картинка */
    const layerTool = selected && (sheet === "scale" || sheet === "rotate") ? sheet : null;

    const updateSelected = (change: (layer: Layer) => Layer) => {
        if (!selected) return;
        commit({...design, layers: layers.map((layer) => layer.id === selected.id ? change(layer) : layer)});
    };

    /** Живое изменение выбранной картинки с ползунка; шаг для «Отменить» запоминает onStart */
    const changeSelected = (next: Layer) => {
        setDesign({...design, layers: layers.map((layer) => layer.id === next.id ? next : layer)});
    };

    const removeLayer = useCallback((id: string) => {
        commit({...design, layers: design.layers.filter((layer) => layer.id !== id)});
        setSelectedId((current) => current === id ? null : current);
    }, [commit, design]);

    /* --- Автосохранение рабочего макета (src/lib/constructorDraftStore.ts) --- */

    /** Последний макет, который уже лежит в хранилище, и изменённый, который ещё ждёт записи */
    const savedRef = useRef(design);
    const unsavedRef = useRef<CaseDesign | null>(null);

    const flushDraft = useCallback(() => {
        const unsaved = unsavedRef.current;
        if (!unsaved) return;
        unsavedRef.current = null;
        savedRef.current = unsaved;
        constructorDraftStore.set(unsaved);
    }, []);

    useEffect(() => {
        if (loading) return;
        // Вернулись к сохранённому (например, отменой) — записывать нечего
        if (design === savedRef.current) {
            unsavedRef.current = null;
            return;
        }
        unsavedRef.current = design;
        const timer = setTimeout(flushDraft, AUTOSAVE_DELAY);
        return () => clearTimeout(timer);
    }, [design, loading, flushDraft]);

    // Страницу обновляют, сворачивают или уходят с неё раньше задержки — дописываем сразу
    useEffect(() => {
        const onVisibilityChange = () => {
            if (document.visibilityState === "hidden") flushDraft();
        };
        document.addEventListener("visibilitychange", onVisibilityChange);
        window.addEventListener("pagehide", flushDraft);
        return () => {
            document.removeEventListener("visibilitychange", onVisibilityChange);
            window.removeEventListener("pagehide", flushDraft);
            flushDraft();
        };
    }, [flushDraft]);

    /* --- Шаг 1: вырез под камеру --- */

    const chooseCameraShape = (shape: CameraShape) => {
        commit({...design, camera: cameraPreset(shape, phone)});
    };

    /** Живое изменение с ползунка; шаг для «Отменить» запоминает onStart */
    const changeCamera = (next: Camera) => {
        setDesign({...design, camera: clampCamera(next, phone)});
    };

    const toggleCameraLock = (locked: boolean) => {
        setCameraLocked(locked);
        if (locked) setSelectedId((current) => current === CAMERA_ID ? null : current);
    };

    const openFilePicker = () => fileRef.current?.click();

    /* --- Шаг 2: загрузка картинок --- */

    const addFiles = useCallback(async (files: File[]) => {
        // inert не останавливает вставку из буфера и события окна: пока макет читается, картинки не принимаем
        if (loading) return;
        const images = files.filter((file) => file.type.startsWith("image/"));
        if (!images.length) return;
        const free = MAX_LAYERS - design.layers.length;
        if (free <= 0) {
            setMessage(layersLimitHint);
            return;
        }
        const errors: string[] = [];
        const added: Layer[] = [];
        for (const file of images.slice(0, free)) {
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
        if (images.length > free) errors.push(layersLimitHint);
        setMessage(errors.length ? errors.join(". ") : null);
        if (!added.length) return;
        commit({...design, layers: [...design.layers, ...added]});
        setSelectedId(added[added.length - 1].id);
    }, [commit, design, loading]);

    const onDrop = (event: React.DragEvent) => {
        event.preventDefault();
        setDragOver(false);
        void addFiles(Array.from(event.dataTransfer.files));
    };

    /* --- Клавиатура и вставка из буфера, как в графических редакторах --- */

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (loading || isTyping(event.target)) return;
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
                    if (cameraLocked) return;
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
                void addFiles(files);
            }
        };
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("paste", onPaste);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("paste", onPaste);
        };
    }, [undo, redo, removeLayer, selectedId, cameraLocked, commit, design, addFiles, loading]);

    /* --- Варианты и готовый макет --- */

    const variantsFull = variants.length >= MAX_VARIANTS;

    const saveVariant = () => {
        if (variantsFull) return;
        const saved = saveVariants([{id: createId(), design}, ...variants]);
        setMessage(saved ? null : "Вариант сохранён только до перезагрузки страницы: картинки слишком большие для браузера");
    };

    const deleteVariant = (id: string) => {
        saveVariants(variants.filter((variant) => variant.id !== id));
    };

    const loadVariant = (variant: Variant) => {
        commit(variant.design);
        setSelectedId(null);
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

    const cameraLock = <CameraLock locked={cameraLocked} onChange={toggleCameraLock}/>;
    const cameraShapePicker = <CameraShapePicker value={camera.shape} onChange={chooseCameraShape} disabled={cameraLocked}/>;
    const cameraSizeFields = (
        <CameraSizeFields camera={camera} phone={phone} disabled={cameraLocked} onStart={remember} onChange={changeCamera}/>
    );
    const toggleSheet = (name: Sheet) => setSheet((current) => current === name ? null : name);

    const layerField = (kind: LayerTransform) => selected && (
        <LayerTransformField kind={kind} layer={selected} phone={phone} onStart={remember} onChange={changeSelected}
                             onReset={() => updateSelected((layer) => ({...layer, rotation: 0}))}/>
    );

    /* Нижнее меню на телефоне: выбрана картинка — её инструменты, иначе общие действия.
       Последняя кнопка (главное действие) всегда видна справа */
    const toolbarTools: ToolbarTool[] = selected ? [
        {label: "Масштаб", icon: "resize", onClick: () => toggleSheet("scale"), pressed: layerTool === "scale"},
        {label: "Поворот", icon: "rotate", onClick: () => toggleSheet("rotate"), pressed: layerTool === "rotate"},
        {label: "Зеркало", icon: "flip", onClick: () => updateSelected(flipLayer)},
        {label: "Удалить", icon: "trash", onClick: () => removeLayer(selected.id)},
        {label: "Готово", icon: "check", onClick: () => setSelectedId(null), accent: true},
    ] : [
        {label: "Вырез", icon: "camera", onClick: () => toggleSheet("camera"), pressed: sheet === "camera"},
        {label: "Фото", icon: "upload", onClick: openFilePicker, disabled: layersFull},
        {label: "Варианты", icon: "sparkle", onClick: () => toggleSheet("variants"), pressed: sheet === "variants"},
        {label: "Скачать", icon: "download", onClick: () => void downloadPreview(), disabled: !layers.length},
        {label: "Заказать", icon: "arrowRight", onClick: addToOrder, disabled: !layers.length, accent: true},
    ];

    /* Варианты: карточка справа на десктопе, шторка на телефоне */
    const variantsContent = (
        <>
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
                            <CasePreview design={variant.design}/>
                        </button>
                        <button type="button" className="layer-thumb-remove" onClick={() => deleteVariant(variant.id)}
                                aria-label={`Удалить вариант ${variants.length - index}`}>
                            <Icon name="close"/>
                        </button>
                    </div>
                ))}
            </div>
        </>
    );

    return (
        <div className="constructor" inert={loading}>
            <div className="constructor-controls">
                <StepCard step={1} title="Настрой вырез под камеру">
                    {cameraLock}
                    {cameraShapePicker}
                    <div className="constructor-ranges">{cameraSizeFields}</div>
                </StepCard>

                <StepCard step={2} title="Загрузи изображение">
                    <Button color="purple" fullWidth iconStart={<Icon name="upload"/>} onClick={openFilePicker}
                            disabled={layersFull}>
                        Выбрать файл
                    </Button>
                    {/* Пока макет читается, поля выбора файла нет: файл, выбранный в этот момент, пропал бы при открытии макета */}
                    {!loading && (
                        <input
                            ref={fileRef}
                            type="file"
                            accept={ACCEPTED_TYPES.join(",")}
                            multiple={MAX_LAYERS > 1}
                            hidden
                            onChange={(event) => {
                                void addFiles(Array.from(event.target.files ?? []));
                                event.target.value = "";
                            }}
                        />
                    )}
                    <p className="constructor-hint">{layersFull ? layersLimitHint : "JPG, PNG, WEBP · до 10 МБ"}</p>
                    <div className="layer-thumbs">
                        {layers.length === 0 && <p className="constructor-hint">Можно перетащить файл на чехол или вставить Ctrl+V</p>}
                        {layers.map((layer) => (
                            <div key={layer.id} className={layer.id === selectedId ? "layer-thumb is-active" : "layer-thumb"}>
                                <button type="button" onClick={() => setSelectedId(layer.id)} aria-label={`Выбрать ${layer.name}`}>
                                    <Image src={layer.src} alt="" width={layer.naturalWidth} height={layer.naturalHeight}/>
                                </button>
                                <button type="button" className="layer-thumb-remove" onClick={() => removeLayer(layer.id)}
                                        aria-label={`Удалить ${layer.name}`}>
                                    <Icon name="close"/>
                                </button>
                            </div>
                        ))}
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
                    <div className="preview-actions">
                        {/* На телефоне инструменты картинки — в нижнем меню, наверху только «Отменить» и «Повторить» */}
                        <button type="button" className="preview-desktop-only" onClick={() => updateSelected(flipLayer)}
                                disabled={!selected} aria-label="Зеркало" title="Отразить по горизонтали">
                            <Icon name="flip"/>
                        </button>
                        <button type="button" className="preview-desktop-only" onClick={() => toggleSheet("scale")}
                                disabled={!selected} aria-pressed={layerTool === "scale"} aria-label="Масштаб"
                                title="Масштаб"><Icon name="resize"/></button>
                        <button type="button" className="preview-desktop-only" onClick={() => toggleSheet("rotate")}
                                disabled={!selected} aria-pressed={layerTool === "rotate"} aria-label="Поворот"
                                title="Поворот"><Icon name="rotate"/></button>
                    </div>
                    <div className="preview-actions">
                        <button type="button" onClick={undo} disabled={!canUndo} aria-label="Отменить (Ctrl+Z)"
                                title="Отменить (Ctrl+Z)"><Icon name="undo"/></button>
                        <button type="button" onClick={redo} disabled={!canRedo} aria-label="Повторить (Ctrl+Y)"
                                title="Повторить (Ctrl+Y)"><Icon name="redo"/></button>
                        <button type="button" className="preview-desktop-only" disabled={!selected}
                                onClick={() => selectedId && removeLayer(selectedId)} aria-label="Удалить картинку (Delete)" title="Удалить картинку (Delete)">
                            <Icon name="trash"/>
                        </button>
                    </div>
                </div>
                {layerTool && <div className="preview-panel">{layerField(layerTool)}</div>}
                <div className="preview-stage">
                    <CaseEditor
                        design={design}
                        selectedId={selectedId}
                        onSelect={setSelectedId}
                        onLayersChange={(next) => setDesign((current) => ({...current, layers: next}))}
                        onCameraChange={(next) => setDesign((current) => ({...current, camera: next}))}
                        cameraLocked={cameraLocked}
                        onInteractionStart={remember}
                        svgRef={svgRef}
                    />
                    {layers.length === 0 && (
                        <button type="button" className="preview-empty" onClick={openFilePicker}>
                            <Icon name="image" size={34}/>
                            Перетащи сюда картинку или нажми, чтобы выбрать
                        </button>
                    )}
                </div>
                {message && <p className="constructor-message" role="alert">{message}</p>}
            </section>

            <aside className="constructor-aside">
                <StepCard title={<><Icon name="sparkle"/> Варианты</>} className="variants">
                    {variantsContent}
                </StepCard>

                <StepCard step={3} title="Готово?" className="ready">
                    <div className="ready-order">
                        <Mascot pose="star" className="ready-mascot"/>
                        <Button color="yellow" size="sm" iconEnd={<Icon name="arrowRight"/>} onClick={addToOrder}
                                disabled={!layers.length}>
                            Добавить в заказ
                        </Button>
                    </div>
                    <Button color="paper" size="sm" fullWidth iconStart={<Icon name="download"/>}
                            onClick={() => void downloadPreview()}
                            disabled={!layers.length}>
                        Скачать превью
                    </Button>
                    <p className="ready-note">
                        <Icon name="sparkle"/>
                        Понравился результат? Теперь можно оформить заказ и превратить идею в реальность!
                    </p>
                </StepCard>
            </aside>

            {welcome && <ConstructorWelcome onFiles={(files) => void addFiles(files)}/>}

            {/* Телефон: вместо панелей слева и справа — нижнее меню и шторка */}
            <div className="constructor-mobile">
                <BottomSheet
                    title="Вырез под камеру"
                    open={sheet === "camera"}
                    onClose={() => setSheet(null)}
                    more={cameraSizeFields}
                >
                    {cameraLock}
                    {cameraShapePicker}
                </BottomSheet>
                <BottomSheet title="Масштаб" open={layerTool === "scale"} onClose={() => setSheet(null)}>
                    {layerField("scale")}
                </BottomSheet>
                <BottomSheet title="Поворот" open={layerTool === "rotate"} onClose={() => setSheet(null)}>
                    {layerField("rotate")}
                </BottomSheet>
                <BottomSheet title="Варианты" open={sheet === "variants"} onClose={() => setSheet(null)}>
                    <div className="variants-sheet">{variantsContent}</div>
                </BottomSheet>
                <ConstructorToolbar tools={toolbarTools}/>
            </div>
        </div>
    );
}

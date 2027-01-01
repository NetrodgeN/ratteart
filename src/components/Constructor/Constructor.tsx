"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import BottomSheet from "@/components/BottomSheet/BottomSheet";
import Button from "@/components/Button/Button";
import CameraLock from "@/components/CameraLock/CameraLock";
import CameraShapePicker from "@/components/CameraShapePicker/CameraShapePicker";
import CameraSizeFields from "@/components/CameraSizeFields/CameraSizeFields";
import CaseEditor, { CAMERA_ID, FLASH_ID } from "@/components/CaseEditor/CaseEditor";
import CasePreview from "@/components/CasePreview/CasePreview";
import ConstructorToolbar, {
  type ToolbarTool,
} from "@/components/ConstructorToolbar/ConstructorToolbar";
import ConstructorWelcome from "@/components/ConstructorWelcome/ConstructorWelcome";
import FlashSizeField from "@/components/FlashSizeField/FlashSizeField";
import FlashToggle from "@/components/FlashToggle/FlashToggle";
import Icon from "@/components/Icon/Icon";
import LayerTransformField from "@/components/LayerTransformField/LayerTransformField";
import PanelSection from "@/components/PanelSection/PanelSection";
import { goals } from "@/lib/analyticsGoals";
import {
  ACCEPTED_TYPES,
  type Camera,
  type CaseDesign,
  cameraPreset,
  cameraShapes,
  type CameraShape,
  clampCamera,
  createId,
  defaultDesign,
  type Flash,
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
import { constructorDraftStore } from "@/lib/constructorDraftStore";
import { exportCasePng } from "@/lib/exportCasePng";
import { clampFlash, flashPreset } from "@/lib/flash";
import { useBrowserStore } from "@/lib/useBrowserStore";
import { useDesignHistory } from "@/lib/useDesignHistory";
import "./Constructor.css";

const layersLimitHint =
  MAX_LAYERS === 1
    ? "Можно положить только одну картинку — нажми «Заменить», чтобы поменять её"
    : `Можно положить не больше ${MAX_LAYERS} картинок — удали одну, чтобы добавить новую`;

/** Шторка на телефоне; масштаб и поворот на десктопе — панель над превью */
type Sheet = "camera" | "variants" | LayerTransform;

/** Раскрытый раздел панели справа (десктоп): одновременно открыт один */
type Section = "camera" | "variants";

const mm = (value: number) => value.toFixed(1);

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement
  && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** Задержка автосохранения: перетаскивание и ползунки меняют макет на каждый кадр */
const AUTOSAVE_DELAY = 500;

/** initialDesign — рабочий макет из браузера (читается только при монтировании, см. ConstructorLoader).
    loading — макет ещё читается: конструктор показан, но недоступен, чтобы загруженный макет не затёр действие клиента */
export default function Constructor({
  initialDesign,
  loading = false,
}: {
  initialDesign?: CaseDesign;
  loading?: boolean;
}) {
  const router = useRouter();
  const {
    design,
    setDesign,
    remember,
    commit,
    undo: undoStep,
    redo: redoStep,
    canUndo,
    canRedo,
  } = useDesignHistory(() => initialDesign ?? defaultDesign());
  /** Приветствие — только для пустого конструктора: с макетом из заказа или прошлого визита оно мешает */
  const [welcome] = useState(() => !loading && !initialDesign?.layers.length);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const variants = useBrowserStore(variantsStore);
  const [message, setMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  /** Сколько картинок сейчас читается: пока идёт чтение, в заказ и превью ушла бы старая картинка */
  const [reading, setReading] = useState(0);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [section, setSection] = useState<Section | null>("variants");
  /** Вырез под камеру закреплён: не двигается и не меняется, пока его не открепят */
  const [cameraLocked, setCameraLocked] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  /** Картинка, которую заменит выбранный файл («Заменить»); null — файл добавляется */
  const replaceRef = useRef<string | null>(null);
  /** Растёт, когда макет подменяют целиком (открыт вариант, «Отменить», «Повторить»): «Заменить»,
      начатое до этого, к подменённому макету не применяется — id картинок в вариантах совпадают */
  const designEpoch = useRef(0);
  /** То же поколение для холста: жест, начатый до подмены макета, обрывается (useCanvasGestures) —
      иначе отложенное движение вернуло бы картинку туда, откуда её только что откатили */
  const [designGeneration, setDesignGeneration] = useState(0);
  const replaceDesign = useCallback(() => {
    designEpoch.current += 1;
    setDesignGeneration((value) => value + 1);
  }, []);
  const undo = useCallback(() => {
    replaceDesign();
    undoStep();
  }, [replaceDesign, undoStep]);
  const redo = useCallback(() => {
    replaceDesign();
    redoStep();
  }, [replaceDesign, redoStep]);

  const { phone, camera, layers, flash } = design;
  const selected = layers.find((layer) => layer.id === selectedId) ?? null;
  /** Масштаб и поворот открыты, только пока выбрана картинка */
  const layerTool = selected && (sheet === "scale" || sheet === "rotate") ? sheet : null;

  const updateSelected = (change: (layer: Layer) => Layer) => {
    if (!selected) return;
    commit({
      ...design,
      layers: layers.map((layer) => (layer.id === selected.id ? change(layer) : layer)),
    });
  };

  /** Живое изменение выбранной картинки с ползунка; шаг для «Отменить» запоминает onStart */
  const changeSelected = (next: Layer) => {
    setDesign({ ...design, layers: layers.map((layer) => (layer.id === next.id ? next : layer)) });
  };

  const removeLayer = useCallback(
    (id: string) => {
      commit({ ...design, layers: design.layers.filter((layer) => layer.id !== id) });
      setSelectedId((current) => (current === id ? null : current));
    },
    [commit, design],
  );

  /* --- Автосохранение рабочего макета (src/lib/constructorDraftStore.ts) --- */

  /** Последний макет, который уже лежит в хранилище, и изменённый, который ещё ждёт записи */
  const savedRef = useRef(design);
  const unsavedRef = useRef<CaseDesign | null>(null);
  /** Цель «начало работы» уже ушла: первое изменение макета за это открытие конструктора */
  const startedRef = useRef(false);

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
    startedRef.current ||= goals.constructorStart();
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
    commit({ ...design, camera: clampCamera(cameraPreset(shape, phone), phone) });
  };

  /** Живое изменение с ползунка; шаг для «Отменить» запоминает onStart */
  const changeCamera = (next: Camera) => {
    setDesign({ ...design, camera: clampCamera(next, phone) });
  };

  /** Булавка закрепляет и вырез, и вспышку */
  const toggleCameraLock = (locked: boolean) => {
    setCameraLocked(locked);
    if (locked)
      setSelectedId((current) => (current === CAMERA_ID || current === FLASH_ID ? null : current));
  };

  /** Новая вспышка встаёт рядом с вырезом и сразу выделена: её видно и можно двигать стрелками */
  const toggleFlash = (on: boolean) => {
    commit({ ...design, flash: on ? flashPreset(camera, phone) : undefined });
    setSelectedId(on ? FLASH_ID : null);
  };

  /** Живое изменение с ползунка; шаг для «Отменить» запоминает onStart */
  const changeFlash = (next: Flash) => {
    setDesign({ ...design, flash: next });
  };

  const openFilePicker = (replaceId: string | null = null) => {
    replaceRef.current = replaceId;
    fileRef.current?.click();
  };

  const toggleSection = (name: Section) =>
    setSection((current) => (current === name ? null : name));

  /** Клик по вырезу или вспышке на холсте раскрывает их настройки в панели */
  const select = (id: string | null) => {
    setSelectedId(id);
    if (id === CAMERA_ID || id === FLASH_ID) setSection("camera");
  };

  /* --- Картинки: файл, перетаскивание на холст, вставка из буфера --- */

  /** replaceId — картинка, на место которой встаёт новая («Заменить») */
  const addFiles = useCallback(
    async (files: File[], replaceId: string | null = null) => {
      // inert не останавливает вставку из буфера и события окна: пока макет читается, картинки не принимаем
      if (loading) return;
      const images = files.filter((file) => file.type.startsWith("image/"));
      if (!images.length) return;
      const kept = design.layers.filter((layer) => layer.id !== replaceId);
      const free = MAX_LAYERS - kept.length;
      if (free <= 0) {
        setMessage(layersLimitHint);
        return;
      }
      const epoch = designEpoch.current;
      const errors: string[] = [];
      const added: Layer[] = [];
      setReading((count) => count + 1);
      try {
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
      } finally {
        // Результат кладётся в макет синхронно ниже — кнопки откроются уже с новой картинкой
        setReading((count) => count - 1);
      }
      // Пока картинка читалась, макет мог измениться (вырез, другая картинка, открытый вариант) —
      // кладём её в актуальный. Ничего не поместилось — шага в истории нет (commit вернёт тот же макет)
      const next = commit((current) => {
        // Заменяемой картинки уже нет или макет подменили целиком (см. designEpoch)
        if (
          replaceId !== null
          && (designEpoch.current !== epoch || !current.layers.some(({ id }) => id === replaceId))
        )
          return current;
        const rest = current.layers.filter(({ id }) => id !== replaceId);
        const fits = added.slice(0, MAX_LAYERS - rest.length);
        return fits.length ? { ...current, layers: [...rest, ...fits] } : current;
      });
      const placed = added.filter((layer) => next.layers.includes(layer));
      // При замене место есть всегда: ничего не встало — значит, замену отклонили
      if (replaceId !== null && added.length && !placed.length)
        errors.push(
          "Макет изменился, пока картинка загружалась — выбери картинку и нажми «Заменить» ещё раз",
        );
      // Не влезло сразу или место заняли, пока картинка читалась
      if (images.length > free || (replaceId === null && placed.length < added.length))
        errors.push(layersLimitHint);
      setMessage(errors.length ? errors.join(". ") : null);
      if (placed.length) setSelectedId(placed[placed.length - 1].id);
    },
    [commit, design, loading],
  );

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
      } else if (selectedId === FLASH_ID && (event.key === "Delete" || event.key === "Backspace")) {
        event.preventDefault();
        if (cameraLocked || !design.flash) return;
        commit({ ...design, flash: undefined });
        setSelectedId(null);
      } else if (
        selectedId
        && selectedId !== CAMERA_ID
        && (event.key === "Delete" || event.key === "Backspace")
      ) {
        event.preventDefault();
        removeLayer(selectedId);
      } else if (selectedId && event.key === "Escape") {
        setSelectedId(null);
      } else if (selectedId && event.key.startsWith("Arrow")) {
        event.preventDefault();
        const step = event.shiftKey ? 5 : 0.5;
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        if (selectedId === CAMERA_ID) {
          if (cameraLocked) return;
          const { camera } = design;
          commit({
            ...design,
            camera: clampCamera({ ...camera, x: camera.x + dx, y: camera.y + dy }, design.phone),
          });
          return;
        }
        if (selectedId === FLASH_ID) {
          const { flash } = design;
          if (cameraLocked || !flash) return;
          commit({
            ...design,
            flash: clampFlash({ ...flash, cx: flash.cx + dx, cy: flash.cy + dy }, design.phone),
          });
          return;
        }
        commit({
          ...design,
          layers: design.layers.map((layer) =>
            layer.id === selectedId ? { ...layer, cx: layer.cx + dx, cy: layer.cy + dy } : layer,
          ),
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

  /** Заказать, скачать, сохранить вариант: есть что и картинка не дочитывается */
  const canExport = layers.length > 0 && !reading;

  const variantsFull = variants.length >= MAX_VARIANTS;

  const saveVariant = () => {
    if (variantsFull || !canExport) return;
    const saved = saveVariants([{ id: createId(), design }, ...variants]);
    setMessage(
      saved
        ? null
        : "Вариант сохранён только до перезагрузки страницы: картинки слишком большие для браузера",
    );
  };

  const deleteVariant = (id: string) => {
    saveVariants(variants.filter((variant) => variant.id !== id));
  };

  const loadVariant = (variant: Variant) => {
    replaceDesign();
    commit(variant.design);
    setSelectedId(null);
  };

  const addToOrder = () => {
    if (saveOrderDesign(design)) {
      goals.constructorOrder();
      router.push("/order");
    } else
      setMessage(
        "Не получилось сохранить макет: картинка слишком большая. Скачай превью и приложи его к заказу",
      );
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

  const cameraLock = (inSheet: boolean) => (
    <CameraLock
      inSheet={inSheet}
      locked={cameraLocked}
      onChange={toggleCameraLock}
    />
  );
  const cameraShapePicker = (
    <CameraShapePicker
      value={camera.shape}
      onChange={chooseCameraShape}
      disabled={cameraLocked}
    />
  );
  const cameraSizeFields = (
    <CameraSizeFields
      camera={camera}
      phone={phone}
      disabled={cameraLocked}
      onStart={remember}
      onChange={changeCamera}
    />
  );
  const flashToggle = (inSheet: boolean) => (
    <FlashToggle
      inSheet={inSheet}
      on={Boolean(flash)}
      disabled={cameraLocked}
      onChange={toggleFlash}
    />
  );
  const flashSizeField = flash && (
    <FlashSizeField
      flash={flash}
      phone={phone}
      disabled={cameraLocked}
      onStart={remember}
      onChange={changeFlash}
    />
  );
  const toggleSheet = (name: Sheet) => setSheet((current) => (current === name ? null : name));

  const layerField = (kind: LayerTransform) =>
    selected && (
      <LayerTransformField
        kind={kind}
        layer={selected}
        phone={phone}
        onStart={remember}
        onChange={changeSelected}
        onReset={() => updateSelected((layer) => ({ ...layer, rotation: 0 }))}
      />
    );

  const replaceSelected = () => selected && openFilePicker(selected.id);

  /* Нижнее меню на телефоне: выбрана картинка — её инструменты, иначе общие действия.
       Последняя кнопка (главное действие) всегда видна справа */
  const toolbarTools: ToolbarTool[] = selected
    ? [
        { label: "Заменить", icon: "upload", onClick: replaceSelected },
        {
          label: "Масштаб",
          icon: "resize",
          onClick: () => toggleSheet("scale"),
          pressed: layerTool === "scale",
        },
        {
          label: "Поворот",
          icon: "rotate",
          onClick: () => toggleSheet("rotate"),
          pressed: layerTool === "rotate",
        },
        { label: "Зеркало", icon: "flip", onClick: () => updateSelected(flipLayer) },
        { label: "Удалить", icon: "trash", onClick: () => removeLayer(selected.id) },
        { label: "Готово", icon: "check", onClick: () => setSelectedId(null), accent: true },
      ]
    : [
        {
          label: "Вырез",
          icon: "camera",
          onClick: () => toggleSheet("camera"),
          pressed: sheet === "camera",
        },
        {
          label: "Варианты",
          icon: "sparkle",
          onClick: () => toggleSheet("variants"),
          pressed: sheet === "variants",
        },
        {
          label: "Скачать",
          icon: "download",
          onClick: () => void downloadPreview(),
          disabled: !canExport,
        },
        {
          label: "Заказать",
          icon: "arrowRight",
          onClick: addToOrder,
          disabled: !canExport,
          accent: true,
        },
      ];

  /* Варианты: раздел панели справа на десктопе, шторка на телефоне.
       Сетка на MAX_VARIANTS мест: сохранённые, «Сохранить», пустые места */
  const emptySlots = Math.max(0, MAX_VARIANTS - variants.length - (variantsFull ? 0 : 1));
  const variantsContent = (
    <>
      <div className="variants-list">
        {variants.map((variant, index) => (
          <div
            className="variant"
            key={variant.id}>
            <button
              type="button"
              className="ym-hide-content"
              onClick={() => loadVariant(variant)}
              aria-label={`Открыть вариант ${variants.length - index}`}>
              <CasePreview design={variant.design} />
            </button>
            <button
              type="button"
              className="layer-thumb-remove"
              onClick={() => deleteVariant(variant.id)}
              aria-label={`Удалить вариант ${variants.length - index}`}>
              <Icon name="close" />
            </button>
          </div>
        ))}
        {!variantsFull && (
          <button
            type="button"
            className="variant-save"
            onClick={saveVariant}
            disabled={!canExport}
            aria-label="Сохранить вариант">
            <Icon name="plus" />
            Сохранить
          </button>
        )}
        {Array.from({ length: emptySlots }, (_, index) => (
          <span
            key={index}
            className="variant-slot"
            aria-hidden="true"
          />
        ))}
      </div>
      <p className="constructor-hint">
        {variantsFull
          ? `Можно сохранить не больше ${MAX_VARIANTS} вариантов — удали один, чтобы добавить новый`
          : "Сохраняй удачные варианты, чтобы сравнить их"}
      </p>
    </>
  );

  const shapeLabel = cameraShapes.find(({ shape }) => shape === camera.shape)?.label;
  const cameraSummary = [
    shapeLabel,
    `${mm(camera.width)} × ${mm(camera.height)} мм`,
    flash && `вспышка ${mm(flash.diameter)} мм`,
    cameraLocked ? "закреплён" : "не закреплён",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className="constructor"
      inert={loading}>
      <section
        className={dragOver ? "constructor-preview is-drag-over" : "constructor-preview"}
        aria-label="Предпросмотр"
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}>
        {/* Пока макет читается, поля выбора файла нет: файл, выбранный в этот момент, пропал бы при открытии макета */}
        {!loading && (
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_TYPES.join(",")}
            multiple={MAX_LAYERS > 1}
            hidden
            onChange={(event) => {
              const replaceId = replaceRef.current;
              replaceRef.current = null;
              void addFiles(Array.from(event.target.files ?? []), replaceId);
              event.target.value = "";
            }}
          />
        )}
        <div className="preview-bar">
          <div className="preview-actions">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              aria-label="Отменить (Ctrl+Z)"
              title="Отменить (Ctrl+Z)">
              <Icon name="undo" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              aria-label="Повторить (Ctrl+Y)"
              title="Повторить (Ctrl+Y)">
              <Icon name="redo" />
            </button>
          </div>
        </div>
        {layerTool && <div className="preview-panel">{layerField(layerTool)}</div>}
        <div className="preview-stage ym-hide-content">
          <CaseEditor
            design={design}
            designGeneration={designGeneration}
            selectedId={selectedId}
            onSelect={select}
            onLayersChange={(next) => setDesign((current) => ({ ...current, layers: next }))}
            onCameraChange={(next) => setDesign((current) => ({ ...current, camera: next }))}
            onFlashChange={(next) => setDesign((current) => ({ ...current, flash: next }))}
            cameraLocked={cameraLocked}
            onInteractionStart={remember}
            onEmptyClick={() => openFilePicker()}
            svgRef={svgRef}
          />
          {layers.length === 0 && (
            // Только подпись: нажимают на сам чехол (onEmptyClick у CaseEditor)
            <div
              className="preview-empty"
              aria-hidden="true">
              <Icon
                name="image"
                size={34}
              />
              <p className="preview-empty-text">Перетащи сюда картинку или нажми, чтобы выбрать</p>
              <p className="preview-empty-formats">JPG, PNG, WEBP · до 10 МБ</p>
            </div>
          )}
        </div>
        {/* Инструменты выбранной картинки — под чехлом; место под них занято всегда, чтобы холст не прыгал.
            На телефоне они в нижнем меню */}
        <div className="preview-context">
          {selected && (
            <div
              className="image-tools"
              role="toolbar"
              aria-label="Инструменты картинки">
              <button
                type="button"
                onClick={replaceSelected}>
                <Icon name="upload" />
                Заменить
              </button>
              <button
                type="button"
                onClick={() => toggleSheet("scale")}
                aria-pressed={layerTool === "scale"}>
                <Icon name="resize" />
                Масштаб
              </button>
              <button
                type="button"
                onClick={() => toggleSheet("rotate")}
                aria-pressed={layerTool === "rotate"}>
                <Icon name="rotate" />
                Поворот
              </button>
              <button
                type="button"
                onClick={() => updateSelected(flipLayer)}
                title="Отразить по горизонтали">
                <Icon name="flip" />
                Зеркало
              </button>
              <button
                type="button"
                className="image-tools-remove"
                onClick={() => removeLayer(selected.id)}
                title="Удалить картинку (Delete)">
                <Icon name="trash" />
                Удалить
              </button>
            </div>
          )}
        </div>
        {message && (
          <p
            className="constructor-message ym-hide-content"
            role="alert">
            {message}
          </p>
        )}
      </section>

      <aside className="constructor-panel">
        <div className="constructor-settings">
          <PanelSection
            title="Вырез под камеру"
            className="camera-settings"
            open={section === "camera"}
            onToggle={() => toggleSection("camera")}
            summary={cameraSummary}>
            {cameraShapePicker}
            <div className="constructor-ranges">{cameraSizeFields}</div>
            <div className="constructor-toggles">
              {flashToggle(false)}
              {cameraLock(false)}
            </div>
            {flashSizeField && <div className="constructor-ranges">{flashSizeField}</div>}
          </PanelSection>

          <PanelSection
            title="Варианты"
            className="variants"
            meta={`${variants.length} из ${MAX_VARIANTS}`}
            open={section === "variants"}
            onToggle={() => toggleSection("variants")}>
            {variantsContent}
          </PanelSection>
        </div>

        <div className="order-cta">
          <Button
            color="ink"
            fullWidth
            iconEnd={<Icon name="arrowRight" />}
            onClick={addToOrder}
            disabled={!canExport}>
            Заказать с этим рисунком
          </Button>
          <Button
            size="sm"
            fullWidth
            iconStart={<Icon name="download" />}
            onClick={() => void downloadPreview()}
            disabled={!canExport}>
            Скачать превью
          </Button>
        </div>
      </aside>

      {welcome && <ConstructorWelcome onFiles={(files) => void addFiles(files)} />}

      {/* Телефон: вместо панели справа — нижнее меню и шторка */}
      <div className="constructor-mobile">
        <BottomSheet
          title="Вырез под камеру"
          open={sheet === "camera"}
          onClose={() => setSheet(null)}
          more={
            <>
              {cameraSizeFields}
              {flashSizeField}
            </>
          }>
          {cameraLock(true)}
          {cameraShapePicker}
          {flashToggle(true)}
        </BottomSheet>
        <BottomSheet
          title="Масштаб"
          open={layerTool === "scale"}
          onClose={() => setSheet(null)}>
          {layerField("scale")}
        </BottomSheet>
        <BottomSheet
          title="Поворот"
          open={layerTool === "rotate"}
          onClose={() => setSheet(null)}>
          {layerField("rotate")}
        </BottomSheet>
        <BottomSheet
          title="Варианты"
          open={sheet === "variants"}
          onClose={() => setSheet(null)}>
          <div className="variants-sheet">{variantsContent}</div>
        </BottomSheet>
        <ConstructorToolbar tools={toolbarTools} />
      </div>
    </div>
  );
}

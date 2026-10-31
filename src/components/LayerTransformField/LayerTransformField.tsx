"use client";

import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import RangeField from "@/components/RangeField/RangeField";
import {
    LAYER_SCALE,
    type Layer,
    layerScale,
    type LayerTransform,
    type PhoneSize,
    rotateLayerTo,
    scaleLayer,
    signedRotation,
} from "@/lib/caseDesign";
import "./LayerTransformField.css";

/** Ползунок масштаба или поворота выбранной картинки (панель над превью на десктопе, шторка на телефоне).
    onChange — «вживую» на каждое движение, onStart — перед началом (для «Отменить»), onReset — поворот в 0° */
export default function LayerTransformField({kind, layer, phone, onStart, onChange, onReset}: {
    kind: LayerTransform;
    layer: Layer;
    phone: PhoneSize;
    onStart: () => void;
    onChange: (layer: Layer) => void;
    onReset: () => void;
}) {
    if (kind === "scale") {
        return (
            <RangeField label="Масштаб" unit="%" step={1} min={LAYER_SCALE.min} max={LAYER_SCALE.max}
                        value={layerScale(layer, phone)} onStart={onStart}
                        onChange={(percent) => onChange(scaleLayer(layer, percent, phone))}/>
        );
    }
    return (
        <div className="layer-rotate">
            <RangeField label="Поворот" unit="°" step={1} min={-180} max={180}
                        value={signedRotation(layer.rotation)} onStart={onStart}
                        onChange={(deg) => onChange(rotateLayerTo(layer, deg))}/>
            <Button color="paper" size="sm" iconStart={<Icon name="reset"/>} disabled={layer.rotation === 0}
                    onClick={onReset}>
                Сбросить
            </Button>
        </div>
    );
}

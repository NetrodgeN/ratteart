"use client";

import RangeField from "@/components/RangeField/RangeField";
import {type Camera, cameraLimits, type PhoneSize, resizeCamera} from "@/lib/caseDesign";

/** Ползунки размера выреза: ширина, высота, скругление углов.
    onChange срабатывает «вживую» на каждое движение; onStart — перед началом (для «Отменить») */
export default function CameraSizeFields({camera, phone, onStart, onChange}: {
    camera: Camera;
    phone: PhoneSize;
    onStart: () => void;
    onChange: (camera: Camera) => void;
}) {
    const limits = cameraLimits(phone);
    return (
        <div>
            <RangeField label="Ширина" value={camera.width} min={limits.min} max={limits.maxWidth}
                        onStart={onStart}
                        onChange={(width) => onChange(resizeCamera(camera, {width}))}/>
            <RangeField label="Высота" value={camera.height} min={limits.min} max={limits.maxHeight}
                        onStart={onStart}
                        onChange={(height) => onChange(resizeCamera(camera, {height}))}/>
            <RangeField label="Углы" value={camera.radius} min={0}
                        max={Math.min(camera.width, camera.height) / 2} onStart={onStart}
                        onChange={(radius) => onChange({...camera, radius})}/>
        </div>
    );
}

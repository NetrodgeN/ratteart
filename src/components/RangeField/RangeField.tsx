import "./RangeField.css";

/** Ползунок с подписью и текущим значением. onStart — перед началом изменения (для «Отменить») */
export default function RangeField({label, value, min, max, step = .5, unit = "мм", onStart, onChange}: {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    onStart?: () => void;
    onChange: (value: number) => void;
}) {
    return (
        <label className="range-field">
            <span className="range-field-label">
                {label}
                <b>{Math.round(value * 10) / 10} {unit}</b>
            </span>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={Math.min(Math.max(value, min), max)}
                onPointerDown={onStart}
                onKeyDown={onStart}
                onChange={(event) => onChange(Number(event.target.value))}
            />
        </label>
    );
}

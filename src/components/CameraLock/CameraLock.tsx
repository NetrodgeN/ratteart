import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import "./CameraLock.css";

/** Кнопка-булавка: закреплённый вырез под камеру нельзя двигать и менять, пока его не открепят */
export default function CameraLock({locked, onChange}: { locked: boolean; onChange: (locked: boolean) => void }) {
    return (
        <div className="camera-lock">
            <Button color={locked ? "yellow" : "paper"} size="sm" iconStart={<Icon name="pin"/>}
                    aria-pressed={locked} onClick={() => onChange(!locked)}>
                {locked ? "Закреплён" : "Закрепить"}
            </Button>
            <span className="camera-lock-hint">
                {locked ? "Открепи, чтобы изменить вырез" : "Вырез можно двигать и менять"}
            </span>
        </div>
    );
}

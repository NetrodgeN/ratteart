import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import "./CameraLock.css";

/** Кнопка-булавка: закреплённые вырезы под камеру и вспышку нельзя двигать и менять, пока их не открепят */
export default function CameraLock({
  locked,
  onChange,
}: {
  locked: boolean;
  onChange: (locked: boolean) => void;
}) {
  return (
    <div className="camera-lock">
      <Button
        color={locked ? "ink" : "line"}
        size="sm"
        iconStart={<Icon name="pin" />}
        aria-pressed={locked}
        onClick={() => onChange(!locked)}>
        {locked ? "Закреплён" : "Закрепить"}
      </Button>
      <span className="camera-lock-hint">
        {locked
          ? "Открепи, чтобы изменить вырез и вспышку"
          : "Вырез и вспышку можно двигать и менять"}
      </span>
    </div>
  );
}

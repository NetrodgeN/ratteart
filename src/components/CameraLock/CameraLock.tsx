import HintToggle from "@/components/HintToggle/HintToggle";
import "./CameraLock.css";

const popupHints = {
  locked: "Открепить, чтобы снова двигать и менять вырез и вспышку",
  unlocked: "Зафиксировать вырез и вспышку, чтобы случайно не сдвинуть",
};
const sheetHints = {
  locked: "Открепи, чтобы изменить вырез и вспышку",
  unlocked: "Вырез и вспышку можно двигать и менять",
};

/** Кнопка-булавка: закреплённые вырезы под камеру и вспышку нельзя двигать и менять, пока их не открепят */
export default function CameraLock({
  locked,
  inSheet = false,
  onChange,
}: {
  locked: boolean;
  /** Шторка на телефоне: текст стоит рядом с кнопкой и поясняет состояние.
      Без него — всплывающая подсказка: что сделает нажатие */
  inSheet?: boolean;
  onChange: (locked: boolean) => void;
}) {
  return (
    <div className="camera-lock">
      <HintToggle
        icon="pin"
        label={locked ? "Закреплён" : "Закрепить"}
        hint={(inSheet ? sheetHints : popupHints)[locked ? "locked" : "unlocked"]}
        pressed={locked}
        onChange={onChange}
      />
    </div>
  );
}

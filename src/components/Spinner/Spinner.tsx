import MouseLogo from "@/components/MouseLogo/MouseLogo";
import "./Spinner.css";

/** Логотип в крутящемся кольце: идёт загрузка, сколько осталось — неизвестно. Место задаёт родитель через className */
export default function Spinner({ label, className }: { label: string; className?: string }) {
  return (
    <span
      role="progressbar"
      aria-label={label}
      className={["spinner", className].filter(Boolean).join(" ")}>
      <MouseLogo size={26} />
    </span>
  );
}

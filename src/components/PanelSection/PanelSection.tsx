"use client";

import Icon from "@/components/Icon/Icon";
import "./PanelSection.css";

/** Раскрывающийся раздел панели конструктора: заголовок-кнопка под тонкой линией.
    Свёрнутый показывает строку-сводку, раскрытый — содержимое */
export default function PanelSection({
  title,
  meta,
  open,
  onToggle,
  summary,
  className,
  children,
}: {
  title: string;
  /** Короткая подпись справа от заголовка, например «2 из 4» */
  meta?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  summary?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={["panel-section", className].filter(Boolean).join(" ")}>
      <h3 className="panel-section-heading">
        <button
          type="button"
          className="panel-section-toggle"
          aria-expanded={open}
          onClick={onToggle}>
          <span className="panel-section-title">{title}</span>
          {meta !== undefined && <span className="panel-section-meta">{meta}</span>}
          <Icon name={open ? "chevronDown" : "chevronRight"} />
        </button>
      </h3>
      {open ? (
        <div className="panel-section-body">{children}</div>
      ) : (
        summary && <p className="panel-section-summary">{summary}</p>
      )}
    </section>
  );
}

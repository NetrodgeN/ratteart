import "./WallNote.css";

/** Короткая надпись на стене в конце страницы: реплика Сони и одно действие под тонкой линией.
    Заменяет баннер с маскотом (DESIGN.md §1: маскот — как можно реже) */
export default function WallNote({
  children,
  action,
}: {
  /** Одна-две короткие фразы от первого лица */
  children: React.ReactNode;
  action: React.ReactNode;
}) {
  return (
    <aside className="wall-note">
      <div className="wall-note-text">{children}</div>
      <div className="wall-note-action">{action}</div>
    </aside>
  );
}

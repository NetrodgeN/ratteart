import "./SectionTitle.css";

/** Заголовок секции — надпись на стене зала, без плашки (DESIGN.md §3).
    id — чтобы секция или таблица называлась этим заголовком через aria-labelledby.
    lead — одна короткая строка под заголовком, когда подсказка нужна прямо у выбора */
export default function SectionTitle({
  children,
  id,
  lead,
}: {
  children: React.ReactNode;
  id?: string;
  lead?: React.ReactNode;
}) {
  return (
    <div className="title-wrap">
      <h2 id={id}>{children}</h2>
      {lead && <p className="title-lead">{lead}</p>}
    </div>
  );
}

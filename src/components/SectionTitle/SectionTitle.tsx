import "./SectionTitle.css";

/** Заголовок секции — надпись на стене зала, без плашки (DESIGN.md §3).
    id — чтобы секция или таблица называлась этим заголовком через aria-labelledby */
export default function SectionTitle({ children, id }: { children: React.ReactNode; id?: string }) {
  return (
    <div className="title-wrap">
      <h2 id={id}>{children}</h2>
    </div>
  );
}

import "./SectionTitle.css";

/** Заголовок секции — надпись на стене зала, без плашки (DESIGN.md §3) */
export default function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="title-wrap">
      <h2>{children}</h2>
    </div>
  );
}

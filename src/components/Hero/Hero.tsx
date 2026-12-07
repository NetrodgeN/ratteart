import "./Hero.css";

/** Шапка внутренней страницы — «надпись на стене» зала: заголовок, лид и по желанию главное действие.
    Без маскота и заливки (DESIGN.md §1, §5) */
export default function Hero({
  title,
  children,
  actions,
}: {
  title: string;
  /** Лид: один-два коротких абзаца; без лида и действий — только заголовок */
  children?: React.ReactNode;
  /** Главное действие страницы под текстом: кнопка и, по желанию, тихая ссылка рядом */
  actions?: React.ReactNode;
}) {
  return (
    <section className={children || actions ? "hero" : "hero hero--title-only"}>
      <h1>{title}</h1>
      {(children || actions) && (
        <div className="hero-copy">
          {children}
          {actions && <div className="hero-actions">{actions}</div>}
        </div>
      )}
    </section>
  );
}

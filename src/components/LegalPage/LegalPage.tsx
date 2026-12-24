import "./LegalPage.css";

/** Юридическая страница: заголовок, дата редакции и текст в узкой колонке */
export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  /** Строка под заголовком, например «Дата вступления в силу: …» */
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <article className="legal">
      <h1>{title}</h1>
      <p className="legal-updated">{updated}</p>
      {children}
    </article>
  );
}

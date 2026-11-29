import Footer from "@/components/Footer/Footer";
import Header from "@/components/Header/Header";
import "./PageLayout.css";

/** Общая обёртка страницы: одна ширина для всех страниц, шапка и низ страницы.
    end — что показать внизу: подвал (footer) или ничего (none) */
export default function PageLayout({
  children,
  end = "footer",
  header = true,
}: {
  children: React.ReactNode;
  end?: "footer" | "none";
  header?: boolean;
}) {
  /* Шапка и подвал — вне <main>: навигация не попадает в основную область для скринридера */
  return (
    <div
      id="top"
      className="page-layout">
      {header && <Header />}
      <main className="page-main">{children}</main>
      {end === "footer" && <Footer />}
    </div>
  );
}

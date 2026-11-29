import Link from "next/link";
import MouseLogo from "@/components/MouseLogo/MouseLogo";
import { TELEGRAM_USERNAME } from "@/lib/contacts";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="line-divider">
        <MouseLogo size={34} />
      </div>
      <p className="footer-links">
        <a
          href={`https://t.me/${TELEGRAM_USERNAME}`}
          target="_blank"
          rel="noopener noreferrer">
          Telegram @{TELEGRAM_USERNAME}
        </a>
        <Link href="/privacy">Политика конфиденциальности</Link>
      </p>
    </footer>
  );
}

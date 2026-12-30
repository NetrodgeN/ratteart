import Link from "next/link";
import CookieSettings from "@/components/CookieSettings/CookieSettings";
import MouseLogo from "@/components/MouseLogo/MouseLogo";
import { TELEGRAM_CHANNEL_URL, TELEGRAM_USERNAME } from "@/lib/contacts";
import { getOperator } from "@/lib/content";
import "./Footer.css";

export default async function Footer() {
  const { email } = await getOperator();
  return (
    <footer className="site-footer">
      <div className="line-divider">
        <MouseLogo size={34} />
      </div>
      <p className="footer-links">
        <a
          href={`https://t.me/${TELEGRAM_USERNAME}`}
          target="_blank"
          rel="noopener noreferrer"
          data-telegram-place="footer">
          Telegram @{TELEGRAM_USERNAME}
        </a>
        <a
          href={TELEGRAM_CHANNEL_URL}
          target="_blank"
          rel="noopener noreferrer">
          Telegram-канал
        </a>
        {email && <a href={`mailto:${email}`}>{email}</a>}
        <Link href="/privacy">Политика конфиденциальности</Link>
        <CookieSettings />
      </p>
    </footer>
  );
}

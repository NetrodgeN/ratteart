import { TELEGRAM_USERNAME } from "@/lib/contacts";

/** Контакт для обращений в юридических текстах: email оператора, пока его нет — Telegram */
export default function OperatorContact({ email }: { email: string }) {
  return email ? (
    <a href={`mailto:${email}`}>{email}</a>
  ) : (
    <a
      href={`https://t.me/${TELEGRAM_USERNAME}`}
      target="_blank"
      rel="noopener noreferrer">
      Telegram @{TELEGRAM_USERNAME}
    </a>
  );
}

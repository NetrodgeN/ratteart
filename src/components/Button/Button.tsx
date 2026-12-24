import Link from "next/link";
import type { TelegramPlace } from "@/lib/analyticsGoals";
import "./Button.css";
import "./Button.colors.css";

/** Виды кнопки зала (DESIGN.md §5) */
export const buttonColors = ["ink", "line"] as const;
export const buttonSizes = ["sm", "md", "lg", "icon"] as const;

export type ButtonColor = (typeof buttonColors)[number];
export type ButtonSize = (typeof buttonSizes)[number];

type ButtonProps = Omit<React.ComponentProps<"button">, "onClick"> & {
  /** Работает и у кнопки, и у ссылки (href) */
  onClick?: React.MouseEventHandler<HTMLElement>;
  /** Вид, см. Button.colors.css: ink — главное действие экрана, line — остальные */
  color?: ButtonColor;
  /** sm / md / lg — текстовые кнопки, icon — квадратная под одну иконку (нужен aria-label) */
  size?: ButtonSize;
  /** Растянуть на всю ширину контейнера */
  fullWidth?: boolean;
  iconStart?: React.ReactNode;
  iconEnd?: React.ReactNode;
  /** Если задан — кнопка рендерится ссылкой (next/link) с тем же видом */
  href?: string;
  /** Только вместе с href: "_blank" открывает ссылку в новой вкладке (с rel="noopener noreferrer") */
  target?: "_blank";
  /** Ссылка в Telegram: место для цели telegram_click (src/lib/analyticsGoals.ts) */
  "data-telegram-place"?: TelegramPlace;
};

export default function Button({
  color = "line",
  size = "md",
  fullWidth = false,
  iconStart,
  iconEnd,
  href,
  target,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: ButtonProps) {
  const classes = ["btn", `btn--${color}`, `btn--${size}`, fullWidth && "btn--block", className]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {iconStart && (
        <span
          className="btn__icon"
          aria-hidden="true">
          {iconStart}
        </span>
      )}
      {children}
      {iconEnd && (
        <span
          className="btn__icon"
          aria-hidden="true">
          {iconEnd}
        </span>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        aria-label={props["aria-label"]}
        target={target}
        data-telegram-place={props["data-telegram-place"]}
        onClick={onClick}
        rel={target === "_blank" ? "noopener noreferrer" : undefined}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      onClick={onClick}
      {...props}>
      {content}
    </button>
  );
}

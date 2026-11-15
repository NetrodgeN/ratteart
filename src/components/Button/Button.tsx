import Link from "next/link";
import "./Button.css";
import "./Button.colors.css";

export const buttonColors = ["purple", "green", "yellow", "pink", "blue", "orange", "mint", "paper"] as const;
export const buttonSizes = ["sm", "md", "lg", "icon"] as const;

export type ButtonColor = (typeof buttonColors)[number];
export type ButtonSize = (typeof buttonSizes)[number];

type ButtonProps = React.ComponentProps<"button"> & {
    /** Цветовой вариант, см. Button.colors.css */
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
};

export default function Button({
                                   color = "purple",
                                   size = "md",
                                   fullWidth = false,
                                   iconStart,
                                   iconEnd,
                                   href,
                                   target,
                                   type = "button",
                                   className,
                                   children,
                                   ...props
                               }: ButtonProps) {
    const classes = ["btn", `btn--${color}`, `btn--${size}`, fullWidth && "btn--block", className]
        .filter(Boolean)
        .join(" ");

    const content = (
        <>
            {iconStart && <span className="btn__icon" aria-hidden="true">{iconStart}</span>}
            {children}
            {iconEnd && <span className="btn__icon" aria-hidden="true">{iconEnd}</span>}
        </>
    );

    if (href) {
        return (
            <Link href={href} className={classes} aria-label={props["aria-label"]}
                  target={target} rel={target === "_blank" ? "noopener noreferrer" : undefined}>
                {content}
            </Link>
        );
    }

    return <button type={type} className={classes} {...props}>{content}</button>;
}

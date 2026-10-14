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
};

export default function Button({
                                   color = "purple",
                                   size = "md",
                                   fullWidth = false,
                                   iconStart,
                                   iconEnd,
                                   type = "button",
                                   className,
                                   children,
                                   ...props
                               }: ButtonProps) {
    const classes = ["btn", `btn--${color}`, `btn--${size}`, fullWidth && "btn--block", className]
        .filter(Boolean)
        .join(" ");

    return (
        <button type={type} className={classes} {...props}>
            {iconStart && <span className="btn__icon" aria-hidden="true">{iconStart}</span>}
            {children}
            {iconEnd && <span className="btn__icon" aria-hidden="true">{iconEnd}</span>}
        </button>
    );
}

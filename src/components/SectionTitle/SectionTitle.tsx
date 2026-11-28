import Icon from "@/components/Icon/Icon";
import MouseLogo from "@/components/MouseLogo/MouseLogo";
import "./SectionTitle.css";

/** Плашка-заголовок секции. Внутри .titled-panel садится на верхнюю рамку панели.
    navy — тёмная плашка у левого края с логотипом-мышкой (страница цен) */
export default function SectionTitle({
  children,
  variant = "mint",
  sparkles = false,
}: {
  children: React.ReactNode;
  variant?: "mint" | "orange" | "yellow" | "navy";
  sparkles?: boolean;
}) {
  return (
    <div className={`title-wrap title-wrap--${variant}`}>
      <span className="title-shadow" />
      <h2>
        {variant === "navy" && (
          <MouseLogo
            size={26}
            className="title-logo"
          />
        )}
        {sparkles && (
          <Icon
            name="sparkle"
            className="title-sparkle"
          />
        )}
        {children}
        {sparkles && (
          <Icon
            name="sparkle"
            className="title-sparkle"
          />
        )}
      </h2>
    </div>
  );
}

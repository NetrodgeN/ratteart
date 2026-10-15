import Icon from "@/components/Icon/Icon";
import "./SectionTitle.css";

/** Плашка-заголовок секции. Внутри .titled-panel садится на верхнюю рамку панели */
export default function SectionTitle({children, variant = "mint", sparkles = false}: {
    children: React.ReactNode;
    variant?: "mint" | "orange";
    sparkles?: boolean;
}) {
    return (
        <div className={`title-wrap title-wrap--${variant}`}>
            <span className="title-shadow"/>
            <h2>
                {sparkles && <Icon name="sparkle" className="title-sparkle"/>}
                {children}
                {sparkles && <Icon name="sparkle" className="title-sparkle"/>}
            </h2>
        </div>
    );
}

import "./SectionTitle.css";

export default function SectionTitle({children, variant}: { children: React.ReactNode; variant?: "orange" }) {
    return (
        <div className={variant === "orange" ? "title-wrap orange-title" : "title-wrap"}>
            <span className="title-shadow"/>
            <h2>{children}</h2>
        </div>
    );
}

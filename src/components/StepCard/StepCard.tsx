import "./StepCard.css";

/** Карточка-шаг с номером в кружке (панели конструктора) */
export default function StepCard({step, title, children, className}: {
    step?: number;
    title: React.ReactNode;
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <section className={["step-card", className].filter(Boolean).join(" ")}>
            <h3 className="step-card-title">
                {step !== undefined && <span className="step-card-number">{step}</span>}
                {title}
            </h3>
            {children}
        </section>
    );
}

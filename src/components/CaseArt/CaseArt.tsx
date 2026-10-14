import "./CaseArt.css";

export default function CaseArt({color = "mint", symbol = "✦"}: { color?: string; symbol?: string }) {
    return (
        <div className={`case-art case-${color}`} aria-hidden="true">
            <span className="case-camera"><i/><i/></span>
            <span className="case-spark spark-a">+</span>
            <span className="case-spark spark-b">·</span>
            <strong>{symbol}</strong>
            <span className="case-wave"/>
        </div>
    );
}

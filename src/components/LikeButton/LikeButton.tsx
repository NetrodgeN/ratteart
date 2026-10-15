import "./LikeButton.css";

/** pill — сердечко со счётчиком, round — только сердечко в кружке (сетка портфолио) */
export default function LikeButton({liked, count, onToggle, variant = "pill", className}: {
    liked: boolean;
    count: number;
    onToggle: () => void;
    variant?: "pill" | "round";
    className?: string;
}) {
    return (
        <button
            type="button"
            className={["like-button", `like-button--${variant}`, liked && "is-liked", className].filter(Boolean).join(" ")}
            aria-pressed={liked}
            aria-label={`${liked ? "Убрать лайк" : "Поставить лайк"} (${count})`}
            onClick={onToggle}
        >
            <span className="like-heart" aria-hidden="true">{liked || variant === "round" ? "♥" : "♡"}</span>
            {variant === "pill" && <span className="like-count">{count}</span>}
        </button>
    );
}

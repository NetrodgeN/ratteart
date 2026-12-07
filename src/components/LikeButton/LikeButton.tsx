import Icon from "@/components/Icon/Icon";
import "./LikeButton.css";

/** pill — сердечко со счётчиком (просмотр работы), round — только сердечко (этикетка в сетке портфолио) */
export default function LikeButton({
  liked,
  count,
  onToggle,
  variant = "pill",
  className,
}: {
  liked: boolean;
  count: number;
  onToggle: () => void;
  variant?: "pill" | "round";
  className?: string;
}) {
  return (
    <button
      type="button"
      className={["like-button", `like-button--${variant}`, liked && "is-liked", className]
        .filter(Boolean)
        .join(" ")}
      aria-pressed={liked}
      aria-label={`${liked ? "Убрать лайк" : "Поставить лайк"} (${count})`}
      onClick={onToggle}>
      <Icon
        name="heart"
        className="like-heart"
      />
      {/* «0» рядом с работой читается как «никому не понравилось» — без лайков только сердечко */}
      {variant === "pill" && count > 0 && <span className="like-count">{count}</span>}
    </button>
  );
}

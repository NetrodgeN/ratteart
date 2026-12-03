import "./DifficultyScale.css";

const STEPS = [1, 2, 3];

/** Шкала сложности из трёх мазков кисти. Не звёзды: «★☆☆» рядом с ценой читается как плохой отзыв,
    а мазки говорят о количестве работы. Закрашенные — .is-on */
export default function DifficultyScale({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className={`difficulty-scale${className ? ` ${className}` : ""}`}
      role="img"
      aria-label={`Сложность: ${value} из ${STEPS.length}`}>
      {STEPS.map((step) => (
        <svg
          key={step}
          className={step <= value ? "is-on" : undefined}
          viewBox="0 0 22 10"
          aria-hidden="true">
          {/* Мазок с нажимом слева и сходом на нет справа */}
          <path d="M1.4 6.9C3.6 4.2 9.4 2.4 20 2.2c.9 0 1.2 1.1.4 1.4C15.6 5.3 9.4 7.4 3 8.6 1.6 8.9.7 7.8 1.4 6.9z" />
        </svg>
      ))}
    </span>
  );
}

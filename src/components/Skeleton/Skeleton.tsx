import "./Skeleton.css";

/** Скелетон: заливка с бегущим бликом на месте того, что ещё грузится. Занимает родителя целиком —
    ему нужны position и размеры. Только вид: для скринридера содержимое описывает сам родитель */
export default function Skeleton() {
  return (
    <span
      className="skeleton"
      aria-hidden="true"
    />
  );
}

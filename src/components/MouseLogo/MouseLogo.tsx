/** Силуэт мышки — логотип в шапке, подвале и кольце загрузки. Уши и голова — один path, а не три фигуры:
    иначе в полупрозрачном цвете (подвал главной на телефоне) места наложения ярче */
export default function MouseLogo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true">
      <path d="M1 8.5a6.5 6.5 0 1 1 13 0a6.5 6.5 0 1 1-13 0zM18 8.5a6.5 6.5 0 1 1 13 0a6.5 6.5 0 1 1-13 0zM5.5 19a10.5 10 0 1 1 21 0a10.5 10 0 1 1-21 0z" />
    </svg>
  );
}

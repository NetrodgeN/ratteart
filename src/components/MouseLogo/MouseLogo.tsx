/** Силуэт мышки — логотип в шапке и подвале */
export default function MouseLogo({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true">
      <circle
        cx="7.5"
        cy="8.5"
        r="6.5"
      />
      <circle
        cx="24.5"
        cy="8.5"
        r="6.5"
      />
      <ellipse
        cx="16"
        cy="19"
        rx="10.5"
        ry="10"
      />
    </svg>
  );
}

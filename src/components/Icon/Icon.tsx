/* Набор линейных иконок в стиле макета. Цвет — currentColor, размер — font-size (1em) или prop size.
   Чтобы добавить иконку: новый ключ в icons с содержимым <svg viewBox="0 0 24 24">. */

const icons = {
  gamepad: (
    <>
      <rect
        x="2"
        y="6"
        width="20"
        height="12"
        rx="6"
      />
      <path d="M6 12h4M8 10v4" />
      <circle
        cx="15.5"
        cy="10.8"
        r=".9"
        fill="currentColor"
      />
      <circle
        cx="17.6"
        cy="13.4"
        r=".9"
        fill="currentColor"
      />
    </>
  ),
  book: (
    <>
      <path d="M2 5c3-1 7-1 10 1 3-2 7-2 10-1v14c-3-1-7-1-10 1-3-2-7-2-10-1z" />
      <path d="M12 6v14M5 9h4M5 12.5h4M15 9h4M15 12.5h4" />
    </>
  ),
  tag: (
    <>
      <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z" />
      <circle
        cx="7.5"
        cy="7.5"
        r="1.5"
      />
      <path d="M10.5 15.5l5-5" />
    </>
  ),
  gear: (
    <>
      <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
      <circle
        cx="12"
        cy="12"
        r="3"
      />
    </>
  ),
  sparkle: (
    <path d="M12 3c.5 4.8 2.2 6.5 9 9-6.8 2.5-8.5 4.2-9 9-.5-4.8-2.2-6.5-9-9 6.8-2.5 8.5-4.2 9-9z" />
  ),
  heart: (
    <path
      fill="currentColor"
      d="M12 20s-7-4.4-9-8.5C1.7 8.6 3.5 5 7 5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.5 0 5.3 3.6 4 6.5-2 4.1-9 8.5-9 8.5z"
    />
  ),
  mail: (
    <>
      <rect
        x="2.5"
        y="5"
        width="19"
        height="14"
        rx="2"
      />
      <path d="M3 7l9 6.5L21 7" />
    </>
  ),
  menu: <path d="M4 6.5h16M4 12h16M4 17.5h16" />,
  arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  upload: (
    <>
      <path d="M7 17.5a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4.5 4.5 0 0 1-.5 9" />
      <path d="M12 20v-8M9 15l3-3 3 3" />
    </>
  ),
  download: <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />,
  phone: (
    <>
      <rect
        x="7"
        y="2.5"
        width="10"
        height="19"
        rx="2.5"
      />
      <path d="M11 18.5h2" />
    </>
  ),
  camera: (
    <>
      <rect
        x="3"
        y="6.5"
        width="18"
        height="13"
        rx="3"
      />
      <path d="M8.5 6.5 10 4h4l1.5 2.5" />
      <circle
        cx="12"
        cy="13"
        r="3.5"
      />
    </>
  ),
  flash: <path d="M13 2 4 14h7l-1 8 9-12h-7z" />,
  resize: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5M4 4l6 6M20 4l-6 6M4 20l6-6M20 20l-6-6" />,
  move: (
    <path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" />
  ),
  flip: <path d="M12 3v18M9 6 3 17h6zM15 6l6 11h-6z" />,
  rotate: (
    <>
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v5h-5" />
    </>
  ),
  reset: (
    <>
      <path d="M4 12a8 8 0 1 0 2.34-5.66" />
      <path d="M4 4v5h5" />
    </>
  ),
  undo: <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />,
  redo: <path d="m15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  minus: <path d="M5 12h14" />,
  pin: <path d="M12 16v5M9 3h6M10 3v6l-4 4v3h12v-3l-4-4V3" />,
  image: (
    <>
      <rect
        x="3"
        y="4"
        width="18"
        height="16"
        rx="2"
      />
      <circle
        cx="9"
        cy="10"
        r="1.8"
      />
      <path d="m21 16-5-5-9 9" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  star: <path d="m12 2.8 2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />,
  pencil: (
    <>
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />
      <path d="m15 5 3 3" />
    </>
  ),
  brush: (
    <>
      <path d="M20.5 3.5 11 13" />
      <path d="M10.5 13.5c-2.5-1-5 .5-5 3 0 1.5-1 2.5-2.5 3 4 1.5 9 .5 9.5-3.5z" />
    </>
  ),
  bag: (
    <>
      <path d="M5 8.5h14l-1.2 11.5H6.2z" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
    </>
  ),
  send: (
    <>
      <path d="M21 3 3 10.5l7 2.5 2.5 7z" />
      <path d="m10 13 4.5-4.5" />
    </>
  ),
  truck: (
    <>
      <path d="M2.5 6h11v10h-11zM13.5 9.5h4l3.5 3.5v3h-7.5" />
      <circle
        cx="6.5"
        cy="17.5"
        r="1.8"
      />
      <circle
        cx="17"
        cy="17.5"
        r="1.8"
      />
    </>
  ),
};

export type IconName = keyof typeof icons;

export default function Icon({
  name,
  size = "1em",
  className,
}: {
  name: IconName;
  size?: number | string;
  className?: string;
}) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      {icons[name]}
    </svg>
  );
}

/* Набор линейных иконок в стиле макета. Цвет — currentColor, размер — font-size (1em) или prop size.
   Чтобы добавить иконку: новый ключ в icons с содержимым <svg viewBox="0 0 24 24">. */

const icons = {
    gamepad: (
        <>
            <rect x="2" y="6" width="20" height="12" rx="6"/>
            <path d="M6 12h4M8 10v4"/>
            <circle cx="15.5" cy="10.8" r=".9" fill="currentColor"/>
            <circle cx="17.6" cy="13.4" r=".9" fill="currentColor"/>
        </>
    ),
    book: (
        <>
            <path d="M2 5c3-1 7-1 10 1 3-2 7-2 10-1v14c-3-1-7-1-10 1-3-2-7-2-10-1z"/>
            <path d="M12 6v14M5 9h4M5 12.5h4M15 9h4M15 12.5h4"/>
        </>
    ),
    tag: (
        <>
            <path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/>
            <circle cx="7.5" cy="7.5" r="1.5"/>
            <path d="M10.5 15.5l5-5"/>
        </>
    ),
    gear: (
        <>
            <path
                d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
            <circle cx="12" cy="12" r="3"/>
        </>
    ),
    sparkle: <path d="M12 3c.5 4.8 2.2 6.5 9 9-6.8 2.5-8.5 4.2-9 9-.5-4.8-2.2-6.5-9-9 6.8-2.5 8.5-4.2 9-9z"/>,
    heart: (
        <path fill="currentColor"
              d="M12 20s-7-4.4-9-8.5C1.7 8.6 3.5 5 7 5c2 0 3.3 1.1 5 3 1.7-1.9 3-3 5-3 3.5 0 5.3 3.6 4 6.5-2 4.1-9 8.5-9 8.5z"/>
    ),
    mail: (
        <>
            <rect x="2.5" y="5" width="19" height="14" rx="2"/>
            <path d="M3 7l9 6.5L21 7"/>
        </>
    ),
    menu: <path d="M4 6.5h16M4 12h16M4 17.5h16"/>,
    arrowLeft: <path d="M19 12H5M11 6l-6 6 6 6"/>,
    arrowRight: <path d="M5 12h14M13 6l6 6-6 6"/>,
    arrowUp: <path d="M12 19V5M6 11l6-6 6 6"/>,
};

export type IconName = keyof typeof icons;

export default function Icon({name, size = "1em", className}: { name: IconName; size?: number | string; className?: string }) {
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
            aria-hidden="true"
        >
            {icons[name]}
        </svg>
    );
}

import "./HeroPaints.css";

/** Сцена hero на главной: пробник красок — карточка на скотче, три выкраса и кисть, которой только что провели мазок.
    Говорит «рисую красками вручную» без чехла и маскота. Украшение рядом с текстом, поэтому скрыта от скринридера */
export default function HeroPaints() {
  return (
    <svg
      className="hero-paints"
      viewBox="0 0 340 260"
      aria-hidden="true"
      focusable="false">
      <g transform="rotate(4 170 130)">
        {/* Печатная тень карточки: сдвиг вниз-вправо без размытия, как у бумажных панелей */}
        <path
          className="hp-shadow"
          d="M62 48H256Q274 48 274 66V202Q274 219 257 219H61Q44 219 44 204V65Q44 48 62 48Z"
        />
        <path
          className="hp-card"
          d="M58 44H252Q270 44 270 62V198Q270 215 253 215H57Q40 215 40 200V61Q40 44 58 44Z"
        />

        {/* Выкраса столбиком у края, как на пробнике: неровные капли с бликом, цвета маскота.
            Зигзагом и разного размера: ровный ряд над мазком читается как лицо, ровный столбик — как светофор */}
        <g transform="translate(84 86) scale(0.9)">
          <path
            className="hp-paint hp-paint--pink"
            d="M-27-5C-28-21-11-30 4-28C20-27 30-14 28 2C27 18 13 28-3 27C-19 26-26 12-27-5Z"
          />
          <path
            className="hp-gloss"
            d="M-15-12Q-10-19-2-20"
          />
        </g>
        <g transform="translate(80 182) rotate(-8) scale(0.66)">
          <path
            className="hp-paint hp-paint--yellow"
            d="M-25-9C-22-24-6-29 8-27C23-24 30-10 27 5C24 20 10 28-6 26C-21 24-28 7-25-9Z"
          />
          <path
            className="hp-gloss"
            d="M-14-14Q-8-20 0-21"
          />
        </g>
        <g transform="translate(104 140) rotate(6) scale(0.74)">
          <path
            className="hp-paint hp-paint--mint"
            d="M-26-3C-27-19-13-28 2-28C18-28 28-16 27 0C26 17 12 27-4 26C-18 25-25 13-26-3Z"
          />
          <path
            className="hp-gloss"
            d="M-15-11Q-9-18-1-19"
          />
        </g>

        {/* Проба кисти: росчерк снизу вверх, от тонкого начала к густому концу у кисти */}
        <path
          className="hp-stroke"
          d="M120 198C146 188 156 152 176 130C190 114 204 100 217 88L229 99C216 112 202 126 188 144C168 170 154 196 120 198Z"
        />

        {/* Кисть только что довела мазок: кончик в краске, ручка уходит за край карточки */}
        <g transform="translate(224 92) rotate(-42)">
          <path
            className="hp-handle"
            d="M58-7C82-6 104-4 118-3Q123 0 118 3C104 4 82 6 58 7Z"
          />
          <rect
            className="hp-ferrule"
            x="34"
            y="-9"
            width="25"
            height="18"
            rx="3"
          />
          <path
            className="hp-crimp"
            d="M42-9V9M50-9V9"
          />
          <path
            className="hp-bristles"
            d="M1 0C8-7 21-9 34-8V8C21 9 8 7 1 0Z"
          />
        </g>
      </g>

      {/* Скотч держит карточку сверху; его рваные концы — зубчики */}
      <path
        className="hp-tape"
        d="M136 30L204 24L206 31L203 36L207 43L205 50L138 56L135 49L139 43L134 37Z"
        transform="rotate(-3 170 40)"
      />
    </svg>
  );
}

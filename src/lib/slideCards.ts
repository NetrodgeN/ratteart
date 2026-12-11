const DURATION = 350;
const SHIFT = "32px";
const EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";

/** Переход между карточками, сложенными в одну ячейку: уходящая гаснет и сдвигается,
    новая проявляется с другой стороны. step 1 — к следующей (уходит влево), -1 — к предыдущей.
    Сдвиг есть только на время перехода, в покое карточки стоят ровно в ячейке и не выходят
    за края страницы. На это время сетка обрезана по горизонтали, иначе мелькнёт скролл.
    Анимирует только при media (например, когда карточки сложены лишь на узком экране)
    и без «уменьшить движение»; иначе ничего не делает: классы меняет React */
export function slideCards(
  grid: HTMLElement,
  from: HTMLElement | undefined,
  to: HTMLElement | undefined,
  step: 1 | -1,
  media = "all",
) {
  if (!from || !to || typeof grid.animate !== "function") return;
  if (!matchMedia(`${media} and (prefers-reduced-motion: no-preference)`).matches) return;
  const away = step === 1 ? `-${SHIFT}` : SHIFT;
  const toward = step === 1 ? SHIFT : `-${SHIFT}`;
  const options = { duration: DURATION, easing: EASE_OUT };

  grid.style.overflowX = "clip";
  // visibility в кадрах: CSS прячет уходящую сразу со сменой класса, а она должна успеть погаснуть
  from.animate(
    [
      { opacity: 1, transform: "none", visibility: "visible" },
      { opacity: 0, transform: `translateX(${away})`, visibility: "visible" },
    ],
    options,
  );
  to.animate(
    [
      { opacity: 0, transform: `translateX(${toward})` },
      { opacity: 1, transform: "none" },
    ],
    options,
  ).onfinish = () => {
    grid.style.overflowX = "";
  };
}

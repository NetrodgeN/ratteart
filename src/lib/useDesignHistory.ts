import { useCallback, useEffect, useRef, useState } from "react";
import type { CaseDesign } from "@/lib/caseDesign";

const HISTORY_LIMIT = 50;

/** Новый макет или функция от текущего — для изменений, которые применяются после await
    (чтение картинки): за это время макет мог поменяться, и снимок до await устарел */
type DesignChange = CaseDesign | ((current: CaseDesign) => CaseDesign);

/** Макет чехла с историей для «Отменить» / «Повторить».
    commit — изменение одним шагом; setDesign + remember — для перетаскивания и ползунков,
    где шаг запоминается один раз в начале, а дальше макет меняется «вживую» */
export function useDesignHistory(initial: () => CaseDesign) {
  const [design, setDesign] = useState<CaseDesign>(initial);
  const [past, setPast] = useState<CaseDesign[]>([]);
  const [future, setFuture] = useState<CaseDesign[]>([]);
  /** Последний макет: commit и remember из старого замыкания (после await) берут его, а не снимок */
  const latest = useRef(design);
  useEffect(() => {
    latest.current = design;
  }, [design]);

  /** Запомнить текущее состояние для «Отменить» */
  const remember = useCallback(() => {
    const current = latest.current;
    setPast((items) => [...items.slice(-HISTORY_LIMIT + 1), current]);
    setFuture([]);
  }, []);

  /** Изменение, которое можно отменить. Возвращает применённый макет;
      функция, вернувшая текущий макет как есть, шага в истории не создаёт */
  const commit = useCallback(
    (change: DesignChange) => {
      const current = latest.current;
      const next = typeof change === "function" ? change(current) : change;
      if (next === current) return current;
      remember();
      latest.current = next;
      setDesign(next);
      return next;
    },
    [remember],
  );

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture((items) => [design, ...items]);
    setDesign(past[past.length - 1]);
    setPast((items) => items.slice(0, -1));
  }, [past, design]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setPast((items) => [...items, design]);
    setDesign(future[0]);
    setFuture((items) => items.slice(1));
  }, [future, design]);

  return {
    design,
    setDesign,
    remember,
    commit,
    undo,
    redo,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  };
}

import {useCallback, useState} from "react";
import type {CaseDesign} from "@/lib/caseDesign";

const HISTORY_LIMIT = 50;

/** Макет чехла с историей для «Отменить» / «Повторить».
    commit — изменение одним шагом; setDesign + remember — для перетаскивания и ползунков,
    где шаг запоминается один раз в начале, а дальше макет меняется «вживую» */
export function useDesignHistory(initial: () => CaseDesign) {
    const [design, setDesign] = useState<CaseDesign>(initial);
    const [past, setPast] = useState<CaseDesign[]>([]);
    const [future, setFuture] = useState<CaseDesign[]>([]);

    /** Запомнить текущее состояние для «Отменить» */
    const remember = useCallback(() => {
        setPast((items) => [...items.slice(-HISTORY_LIMIT + 1), design]);
        setFuture([]);
    }, [design]);

    /** Изменение, которое можно отменить */
    const commit = useCallback((next: CaseDesign) => {
        remember();
        setDesign(next);
    }, [remember]);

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

    return {design, setDesign, remember, commit, undo, redo, canUndo: past.length > 0, canRedo: future.length > 0};
}

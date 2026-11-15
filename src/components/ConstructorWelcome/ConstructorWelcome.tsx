"use client";

import {useRef, useState} from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import Mascot from "@/components/Mascot/Mascot";
import Modal from "@/components/Modal/Modal";
import {ACCEPTED_TYPES, MAX_LAYERS} from "@/lib/caseDesign";
import {useBrowserValue} from "@/lib/useBrowserValue";
import "./ConstructorWelcome.css";

const SEEN_KEY = "constructor-welcome-seen";

const wasSeen = () => {
    try {
        return localStorage.getItem(SEEN_KEY) === "1";
    } catch {
        // Хранилище недоступно (приватный режим) — лучше не показывать окно каждый раз
        return true;
    }
};

const isFirstVisit = () => !wasSeen();

const markSeen = () => {
    try {
        localStorage.setItem(SEEN_KEY, "1");
    } catch {
        // Не запомнили — покажется ещё раз, не страшно
    }
};

/** Приветствие при первом заходе в конструктор: сразу загрузить картинку или начать без неё.
    Свой input внутри окна: модальный <dialog> делает остальную страницу недоступной, и чужой input не откроется */
export default function ConstructorWelcome({onFiles}: { onFiles: (files: File[]) => void }) {
    // localStorage есть только в браузере — решаем после гидратации
    const firstVisit = useBrowserValue(isFirstVisit, false);
    const [dismissed, setDismissed] = useState(false);
    const open = firstVisit && !dismissed;
    const fileRef = useRef<HTMLInputElement>(null);

    const close = () => {
        markSeen();
        setDismissed(true);
    };

    return (
        <Modal open={open} title="Создадим твой чехол?" className="constructor-welcome">
            <Mascot pose="painter" className="constructor-welcome-mascot"/>
            <p className="constructor-welcome-text">
                Загрузи картинку — а разместить её на чехле поможет конструктор
            </p>
            <div className="constructor-welcome-actions">
                <Button color="purple" fullWidth iconStart={<Icon name="upload"/>} onClick={() => fileRef.current?.click()}>
                    Загрузить изображение
                </Button>
                <Button color="paper" size="sm" fullWidth onClick={close}>
                    Начать без изображения
                </Button>
            </div>
            <input
                ref={fileRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                multiple={MAX_LAYERS > 1}
                hidden
                onChange={(event) => {
                    const files = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    // Передумал в окне выбора файла — остаёмся в приветствии
                    if (!files.length) return;
                    close();
                    onFiles(files);
                }}
            />
        </Modal>
    );
}

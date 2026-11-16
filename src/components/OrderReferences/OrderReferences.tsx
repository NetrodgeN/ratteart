"use client";

import Image from "next/image";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useRef, useState} from "react";
import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import {ACCEPTED_TYPES, defaultDesign, layerFromFile} from "@/lib/caseDesign";
import {constructorDraftStore} from "@/lib/constructorDraftStore";
import {MAX_REFERENCES, REFERENCES_LIMIT_HINT, referencesStore} from "@/lib/referencesStore";
import {useBrowserStore} from "@/lib/useBrowserStore";
import "./OrderReferences.css";

/** Референсы к заказу своего дизайна: до отправки заявки лежат только в браузере (src/lib/referencesStore.ts).
    constructorHint — показать подпись «примерить в конструкторе» (пока в заказе нет макета) */
export default function OrderReferences({constructorHint = false}: { constructorHint?: boolean }) {
    const router = useRouter();
    const {items, persisted} = useBrowserStore(referencesStore);
    const [errors, setErrors] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const full = items.length >= MAX_REFERENCES;

    const addFiles = async (files: File[]) => {
        if (!files.length) return;
        setBusy(true);
        try {
            setErrors(await referencesStore.add(files));
        } finally {
            setBusy(false);
        }
    };

    /** Первый референс — на холст вместо прежних картинок; размер чехла и вырез остаются от рабочего макета */
    const tryInConstructor = async () => {
        const first = items[0];
        setBusy(true);
        try {
            const base = await constructorDraftStore.read() ?? defaultDesign();
            const layer = await layerFromFile(new File([first.blob], first.name, {type: first.blob.type}), base.phone);
            constructorDraftStore.set({...base, layers: [layer]});
            router.push("/constructor");
        } catch {
            setErrors(["Не удалось подготовить картинку для конструктора"]);
            setBusy(false);
        }
    };

    return (
        <div className="order-references">
            <b>Референсы</b>
            <span className="order-references-note">
                Картинки, на которые стоит ориентироваться: до {MAX_REFERENCES} шт., JPG, PNG или WEBP
            </span>
            {items.length > 0 && (
                <ul className="order-references-list">
                    {items.map((reference) => (
                        <li key={reference.id}>
                            <Image src={reference.url} alt={reference.name} width={64} height={64}/>
                            <button type="button" className="order-references-remove"
                                    onClick={() => void referencesStore.remove(reference.id)}
                                    aria-label={`Убрать ${reference.name}`}>
                                <Icon name="close"/>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <Button color="paper" size="sm" iconStart={<Icon name="upload"/>} disabled={full || busy}
                    onClick={() => fileRef.current?.click()}>
                {busy ? "готовим…" : "приложить картинку"}
            </Button>
            <input
                ref={fileRef}
                type="file"
                accept={ACCEPTED_TYPES.join(",")}
                multiple
                hidden
                aria-label="Референсы"
                onChange={(event) => {
                    void addFiles(Array.from(event.target.files ?? []));
                    event.target.value = "";
                }}
            />
            {full && <p className="order-references-note">{REFERENCES_LIMIT_HINT}</p>}
            {errors.length > 0 && <p className="order-references-error" role="alert">{errors.join(". ")}</p>}
            {!persisted && items.length > 0 && (
                <p className="order-references-note" role="status">
                    Браузер не даёт сохранить картинки: с заявкой они уйдут, но после перезагрузки страницы пропадут
                </p>
            )}
            {constructorHint && (
                <p className="order-references-note">
                    Хочешь увидеть, как это будет на чехле? Можно{" "}
                    {items.length > 0 ? (
                        <button type="button" className="plain-link" disabled={busy} onClick={() => void tryInConstructor()}>
                            примерить в конструкторе
                        </button>
                    ) : (
                        <Link href="/constructor" className="plain-link">примерить в конструкторе</Link>
                    )}
                </p>
            )}
        </div>
    );
}

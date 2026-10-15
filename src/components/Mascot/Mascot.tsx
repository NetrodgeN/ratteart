import Image from "next/image";
import {asset} from "@/lib/asset";
import "./Mascot.css";

/* Мышка-Художница — позы с листа персонажа (mascot.jpg).
   Картинки пока вырезаны из листа (PNG с прозрачным фоном, низкое разрешение) — заменить на исходники. */
const poses = {
    /** Активная / дружелюбная: приветствует, подбадривает */
    friendly: {src: "/mascot/friendly.png", width: 230, height: 213},
    /** Любопытная: показывает примеры работ и категории */
    curious: {src: "/mascot/curious.png", width: 220, height: 212},
    /** Целеустремлённая: подталкивает к действию */
    purposeful: {src: "/mascot/purposeful.png", width: 215, height: 112},
    /** Помощница с палитрой: отвечает на вопросы */
    helper: {src: "/mascot/helper.png", width: 137, height: 95},
    /** Голова с улыбкой — выглядывает из-за края блока */
    peek: {src: "/mascot/peek.png", width: 140, height: 92},
};

export type MascotPose = keyof typeof poses;

export default function Mascot({pose, className, preload = false}: {
    pose: MascotPose;
    className?: string;
    preload?: boolean;
}) {
    const {src, width, height} = poses[pose];
    return (
        <Image
            src={asset(src)}
            width={width}
            height={height}
            alt="Мышка-Художница"
            preload={preload}
            className={["mascot", className].filter(Boolean).join(" ")}
        />
    );
}

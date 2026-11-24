/* PNG-превью чехла из SVG-холста (CaseEditor или CasePreview): без ручек и полей редактора. Только в браузере. */

import type {CaseDesign} from "@/lib/caseDesign";

/** Элементы с этим классом в PNG не попадают (ручки, направляющие, призрак картинки) */
export const NO_EXPORT = "no-export";

export async function exportCasePng(svg: SVGSVGElement, design: CaseDesign, pxPerMm = 10): Promise<Blob> {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    // Стили из CSS в отдельный файл не попадут — переносим их в атрибуты. Всем элементам, а не списку классов:
    // новый класс в отрисовке (например, у маски) иначе молча ломал бы PNG. Клон и оригинал идут в одном порядке
    const originals = svg.querySelectorAll<SVGElement>("*");
    clone.querySelectorAll<SVGElement>("*").forEach((node, index) => {
        const style = getComputedStyle(originals[index]);
        node.setAttribute("fill", style.fill);
        node.setAttribute("stroke", style.stroke);
        node.setAttribute("opacity", style.opacity);
        if (!node.hasAttribute("stroke-width")) node.setAttribute("stroke-width", style.strokeWidth);
    });
    clone.querySelectorAll(`.${NO_EXPORT}`).forEach((node) => node.remove());
    // Поля редактора (inline padding) в PNG не нужны: без CSS они сдвинули бы чехол
    clone.removeAttribute("style");
    const width = Math.round(design.phone.width * pxPerMm);
    const height = Math.round(design.phone.height * pxPerMm);
    clone.setAttribute("viewBox", `0 0 ${design.phone.width} ${design.phone.height}`);
    clone.setAttribute("width", String(width));
    clone.setAttribute("height", String(height));
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");

    const markup = new XMLSerializer().serializeToString(clone);
    const url = URL.createObjectURL(new Blob([markup], {type: "image/svg+xml"}));
    try {
        const image = new Image();
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
            image.src = url;
        });
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d")!.drawImage(image, 0, 0, width, height);
        return await new Promise<Blob>((resolve, reject) =>
            canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Не удалось сохранить PNG")), "image/png"));
    } finally {
        URL.revokeObjectURL(url);
    }
}

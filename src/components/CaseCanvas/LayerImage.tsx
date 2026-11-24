import type {Layer} from "@/lib/caseDesign";

/** Положение картинки на холсте: центр и поворот */
export const layerTransform = (layer: Layer) => `translate(${layer.cx} ${layer.cy}) rotate(${layer.rotation})`;

/** Картинка слоя вокруг начала координат; ставится на место через layerTransform у родительской <g> */
export default function LayerImage({layer}: { layer: Layer }) {
    return (
        <image
            href={layer.src}
            x={-layer.width / 2}
            y={-layer.height / 2}
            width={layer.width}
            height={layer.height}
            preserveAspectRatio="none"
            transform={layer.flipX ? "scale(-1 1)" : undefined}
        />
    );
}

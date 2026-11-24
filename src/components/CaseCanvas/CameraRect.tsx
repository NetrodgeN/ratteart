import type {Camera} from "@/lib/caseDesign";

/** Бортик вокруг выреза под камеру, мм */
export const CAMERA_RIM = 1.2;

/** Прямоугольник выреза под камеру, расширенный на grow мм: для маски, бортика, захвата и рамки выделения */
export default function CameraRect({camera, grow = 0, ...props}: { camera: Camera; grow?: number } & React.SVGProps<SVGRectElement>) {
    return (
        <rect
            x={camera.x - grow}
            y={camera.y - grow}
            width={camera.width + grow * 2}
            height={camera.height + grow * 2}
            rx={camera.radius + grow}
            {...props}
        />
    );
}

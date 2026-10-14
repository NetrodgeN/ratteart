import "./SketchButton.css";

type SketchButtonProps = React.ComponentProps<"button"> & {
    color: "orange" | "blue" | "green" | "yellow";
};

export default function SketchButton({color, className, ...props}: SketchButtonProps) {
    return <button className={["sketch-button", color, className].filter(Boolean).join(" ")} {...props} />;
}

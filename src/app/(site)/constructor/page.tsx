import ConstructorLoader from "@/components/Constructor/ConstructorLoader";
import pageMetadata from "@/lib/pageMetadata";
import "./constructor.css";

export const generateMetadata = () => pageMetadata("/constructor");

export default function ConstructorPage() {
  return <ConstructorLoader />;
}

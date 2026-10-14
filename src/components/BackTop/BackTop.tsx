"use client";

import {scrollTo} from "@/lib/scrollTo";
import "./BackTop.css";

export default function BackTop() {
    return <button className="back-top" onClick={() => scrollTo("top")}>↑ наверх</button>;
}

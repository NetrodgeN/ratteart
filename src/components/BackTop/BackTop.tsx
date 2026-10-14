"use client";

import Button from "@/components/Button/Button";
import {scrollTo} from "@/lib/scrollTo";
import "./BackTop.css";

export default function BackTop() {
    return (
        <div className="back-top">
            <Button color="orange" iconStart="↑" onClick={() => scrollTo("top")}>наверх</Button>
        </div>
    );
}

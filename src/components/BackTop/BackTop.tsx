"use client";

import Button from "@/components/Button/Button";
import Icon from "@/components/Icon/Icon";
import { scrollTo } from "@/lib/scrollTo";
import "./BackTop.css";

export default function BackTop() {
  return (
    <div className="back-top line-divider">
      <Button
        color="orange"
        iconStart={<Icon name="arrowUp" />}
        onClick={() => scrollTo("top")}>
        Наверх
      </Button>
    </div>
  );
}

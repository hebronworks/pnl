"use client";

import { useEffect, useState } from "react";

/** 문의 버튼이나 폼이 화면에 보이는 동안에는 내려간다. */
export default function BottomCta() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const visible = new Set<Element>();
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? visible.add(e.target) : visible.delete(e.target);
      setShown(visible.size === 0);
    });
    document.querySelectorAll("[data-hide-cta]").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);
  return (
    <div className="bottom-cta" data-shown={shown} inert={!shown}>
      <a className="button press" href="#form">문의 남기기</a>
    </div>
  );
}

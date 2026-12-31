"use client";

import { useEffect, useState } from "react";
import { PHONE } from "@/lib/content";

/** 화면 아래에 고정된 신청 버튼. 첫 화면과 문의 폼이 보이는 동안에는 가리지 않게 내려간다. */
export default function StickyCta() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const visible = new Set<Element>();
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      }
      setShown(visible.size === 0);
    }, { rootMargin: "-64px 0px -96px" });
    document.querySelectorAll("[data-form] form, .h-hero .h-actions, .h-footer").forEach((el) => watch.observe(el));
    return () => watch.disconnect();
  }, []);
  return (
    <aside className="h-sticky" aria-label="문의 안내" data-shown={shown} inert={!shown}>
      <div>
        <p><strong>빚 고민, 혼자 버티지 마세요</strong>성함과 연락처만 남기시면 빠르게 연락드리겠습니다.</p>
        <a className="h-sticky-tel press" href={`tel:${PHONE}`}>전화 상담</a>
        <a className="h-sticky-go press" href="#form" onClick={(e) => {
          const distance = (el: Element) => Math.abs(el.getBoundingClientRect().top);
          const [nearest] = [...document.querySelectorAll("[data-form]")].sort((a, b) => distance(a) - distance(b));
          if (!nearest) return;
          e.preventDefault();
          nearest.scrollIntoView();
        }}>문의 남기기</a>
      </div>
    </aside>
  );
}

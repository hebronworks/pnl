"use client";

import { useEffect } from "react";
import { markVisited } from "@/lib/visited";

// 화면에 들어올 때 하나씩 떠오를 요소. 첫 화면은 globals.css의 .hero가 맡는다.
const TARGETS = [
  ".head p", "main h2", ".accordion > div", ".ticker", ".form > :not(.head)",
  "[data-rise]", ".photo", ".profile h3", ".profile li", ".solutions li", ".closing p", ".footer > *",
].join(",");

/** 스크롤하면 요소가 아래에서 차례로 떠오른다. 스크립트가 없거나 동작 줄이기 설정이면 처음부터 다 보인다. */
export default function RiseOnView() {
  useEffect(markVisited, []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // 하단 문의 카드가 있으면 가려지지 않게 카드 위로 올라온 뒤에 시작한다
    const card = document.querySelector<HTMLElement>(".bottom-cta");
    const margin = card ? 160 : 60;
    const waiting = new Set<HTMLElement>();
    const watch = new IntersectionObserver((entries) => {
      let order = 0;
      for (const { isIntersecting, boundingClientRect, target } of entries) {
        const passed = boundingClientRect.bottom < 0;
        if (!isIntersecting && !passed) continue;
        const el = target as HTMLElement;
        watch.unobserve(el);
        waiting.delete(el);
        el.style.opacity = "";
        if (passed) continue;
        el.animate(
          [{ opacity: 0, transform: "translateY(36px)" }, { opacity: 1, transform: "none" }],
          { duration: 700, delay: Math.min(order++, 4) * 80, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" },
        );
      }
    }, { rootMargin: `0px 0px -${margin}px` });
    // 하단 카드가 아직 없으면 처음 화면에 보이는 요소는 바로 보여 준다
    const covered = card?.dataset.shown === "true" ? margin : 0;
    document.querySelectorAll<HTMLElement>(TARGETS).forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight - covered) return;
      el.style.opacity = "0";
      waiting.add(el);
      watch.observe(el);
    });
    const showAll = () => waiting.forEach((el) => { el.style.opacity = ""; });
    addEventListener("beforeprint", showAll);
    return () => { watch.disconnect(); showAll(); removeEventListener("beforeprint", showAll); };
  }, []);
  return null;
}

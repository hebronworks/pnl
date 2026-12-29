"use client";

import { useEffect } from "react";
import { markVisited } from "@/lib/visited";

/** data-rise 요소가 화면에 처음 들어올 때 아래에서 떠오르게 한다. */
export default function RiseOnView() {
  useEffect(markVisited, []);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        target.animate(
          [{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }],
          { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" },
        );
      }
    });
    document.querySelectorAll("[data-rise]").forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);
  return null;
}

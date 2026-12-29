"use client";

import { useEffect, useState } from "react";

/** selector 요소가 위로 올라가 헤더(64px) 뒤로 가려지면 true */
export function usePassed(selector: string | undefined, whole: boolean) {
  const [passed, setPassed] = useState(false);
  useEffect(() => {
    const el = selector && document.querySelector(selector);
    if (!el) return;
    const watch = new IntersectionObserver(([e]) => {
      const { top, bottom } = e.boundingClientRect;
      setPassed(whole ? bottom <= 65 : top < 72);
    }, { rootMargin: whole ? "-64px 0px 0px" : "-72px 0px 0px", threshold: whole ? 0 : 1 });
    watch.observe(el);
    return () => watch.disconnect();
  }, [selector, whole]);
  return passed;
}

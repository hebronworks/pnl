"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";

type Style = "1" | "2";
const names: Record<Style, [string, string]> = {
  "1": ["스타일 1", "기존 페이지"],
  "2": ["스타일 2", "새로운 스타일"],
};

// 처리방침에 다녀와도 고른 스타일이 그대로 남는다
let current: Style = "1";

const sections = () => [...document.querySelectorAll<HTMLElement>("main > section, footer")];

/**
 * 시안 비교용. 넓은 화면에서는 프레임 옆 버튼으로 바꾸고, 휴대폰에서는 주소 뒤에 ?style=2를 붙여 본다.
 * 스타일을 정하면 이 컴포넌트를 지우고 app/page.tsx에서 고른 페이지만 내보내면 된다.
 */
export default function StyleSwitch({ original, modern }: { original: ReactNode; modern: ReactNode }) {
  const [style, setStyle] = useState<Style>(current);
  const keep = useRef<{ index: number; ratio: number } | null>(null);

  useLayoutEffect(() => {
    const asked = new URLSearchParams(location.search).get("style");
    if (asked === "1" || asked === "2") { current = asked; setStyle(asked); }
  }, []);

  // 바꾸기 전에 보던 섹션을 그대로 보여 준다
  useLayoutEffect(() => {
    if (!keep.current) return;
    const { index, ratio } = keep.current;
    keep.current = null;
    const el = sections()[index];
    if (el) scrollTo({ top: scrollY + el.getBoundingClientRect().top - 64 + el.offsetHeight * ratio, behavior: "instant" });
  }, [style]);

  function choose(next: Style) {
    if (next === style) return;
    const all = sections();
    const index = Math.max(0, all.findLastIndex((el) => el.getBoundingClientRect().top <= 65));
    const { top, height } = all[index].getBoundingClientRect();
    keep.current = { index, ratio: Math.max(0, 64 - top) / height };
    current = next;
    const url = new URL(location.href);
    url.searchParams.set("style", next);
    history.replaceState(history.state, "", url);
    setStyle(next);
  }

  return (
    <>
      <div key={style}>{style === "1" ? original : modern}</div>
      <aside className="switch" aria-label="스타일 비교">
        <p>스타일 비교</p>
        {(["1", "2"] as const).map((s) => (
          <button key={s} type="button" className="press" aria-pressed={style === s} onClick={() => choose(s)}>
            <span className={`switch-thumb switch-thumb-${s}`} aria-hidden="true"><i /><i /><i /></span>
            <span><strong>{names[s][0]}</strong>{names[s][1]}</span>
          </button>
        ))}
      </aside>
    </>
  );
}

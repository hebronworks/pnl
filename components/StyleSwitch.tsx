"use client";

import { useEffect, useLayoutEffect } from "react";
import { BASE, SHOW_COMPARE, STYLES, type Style } from "@/lib/style";
import { restoreScroll } from "@/lib/submitScroll";
import { rememberPage } from "@/lib/visited";

const names: Record<Style, string> = { "1": "기존 페이지", "2": "새로운 스타일", "3": "공감 문구", "4": "2% 문구" };

/** 화면에 뜬 스타일을 기억하고, 예전 비교 주소(?style=2)는 /hsps2로 보낸다. 비교 버튼은 SHOW_COMPARE로 켠다. */
export default function StyleSwitch({ style }: { style: Style }) {
  useLayoutEffect(() => { restoreScroll(); }, []);
  useEffect(() => {
    rememberPage(location.pathname);
    const params = new URLSearchParams(location.search);
    const asked = params.get("style");
    if (!asked) return;
    params.delete("style");
    const rest = params.toString();
    if ((STYLES as readonly string[]).includes(asked)) location.replace(`${BASE}/hsps${asked}${rest && `?${rest}`}`);
  }, []);

  if (!SHOW_COMPARE) return null;
  return (
    <aside className="switch" aria-label="스타일 비교">
      <p>스타일 비교</p>
      {STYLES.map((s) => (
        <button key={s} type="button" className="press" aria-pressed={style === s} onClick={() => location.assign(`${BASE}/hsps${s}`)}>
          <span className={`switch-thumb switch-thumb-${s === "1" ? 1 : 2}`} aria-hidden="true"><i /><i /><i /></span>
          <span><strong>스타일 {s}</strong>{names[s]}</span>
        </button>
      ))}
    </aside>
  );
}

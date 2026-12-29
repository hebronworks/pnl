"use client";

import { usePassed } from "../usePassed";

/** 첫 화면에서는 영상 위에 투명하게 떠 있다가, 제목이 닿을 때쯤 흰 배경으로 바뀐다. */
export default function ModernHeader() {
  const solid = usePassed(".t-hero h1", false);
  return (
    <header className="t-header" data-solid={solid}>
      <div className="logo">법무법인 피앤엘</div>
      <a className="press" href="#form">문의하기</a>
    </header>
  );
}

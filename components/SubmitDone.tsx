"use client";

import { useLayoutEffect, useState } from "react";
import { BASE } from "@/lib/style";
import { lastPage } from "@/lib/visited";
import { Check } from "./icons";

export default function SubmitDone() {
  const [home, setHome] = useState(`${BASE}/`);
  const [modern, setModern] = useState(true);
  const [wide, setWide] = useState(true);
  useLayoutEffect(() => {
    const page = lastPage();
    if (page) setHome(page);
    const landing = /hsps\d/.test(page);
    setWide(!landing);
    setModern(!landing || /hsps[2-4]/.test(page));
  }, []);

  return (
    <div className={`${wide ? "site" : "page"}${modern ? " modern" : ""}`}>
      <main className="submit-done" data-modern={modern}>
        <span className="sent-mark"><Check /></span>
        <h1>문의가 접수되었습니다.<br />빠르게 연락드리겠습니다.</h1>
        <p className="submit-closing">의뢰인의 새로운<br />시작을 위해<br />최선을 다하겠습니다.</p>
        <a className="button press" href={home} onClick={(e) => {
          // 문의하던 자리로 뒤로가기. 주소로 바로 들어왔으면 랜딩으로 간다
          if (!document.referrer.startsWith(`${location.origin}/`) || history.length < 2 || e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          history.back();
        }}>이전으로 돌아가기</a>
      </main>
    </div>
  );
}

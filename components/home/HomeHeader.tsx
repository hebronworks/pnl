"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PHONE } from "@/lib/content";

const menu = [
  ["변호사 소개", "/#lawyers"],
  ["성공사례", "/cases"],
  ["자주 묻는 질문", "/#faq"],
  ["오시는 길", "/#location"],
] as const;

/** overlay: 첫 화면 영상 위에서는 투명하다가 내려가면 흰 배경이 된다 */
export default function HomeHeader({ overlay = false }: { overlay?: boolean }) {
  const [top, setTop] = useState(overlay);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!overlay) return;
    const sync = () => setTop(scrollY < 40);
    sync();
    addEventListener("scroll", sync, { passive: true });
    return () => removeEventListener("scroll", sync);
  }, [overlay]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open]);

  return (
    <header className="h-header" data-clear={top && !open} data-overlay={overlay}>
      <div className="h-wrap">
        <Link href="/" className="h-logo" onClick={() => setOpen(false)}>법무법인 피앤엘 <span>회생파산센터</span></Link>
        <nav id="h-menu" data-open={open} aria-label="주 메뉴">
          {menu.map(([label, href]) => <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>)}
        </nav>
        <a className="h-tel" href={`tel:${PHONE}`}>{PHONE}</a>
        <a className="h-ask press" href="#form" onClick={() => setOpen(false)}>문의하기</a>
        <button type="button" className="h-burger" aria-label={open ? "메뉴 닫기" : "메뉴 열기"} aria-expanded={open} aria-controls="h-menu" onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
    </header>
  );
}

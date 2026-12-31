"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type Case, HOME_COUNT } from "@/lib/cases";
import CaseArticle from "../home/CaseArticle";
import CasesSection from "../home/CasesSection";
import { adminImage } from "./api";
import { Icon } from "./ui";

/** 저장하기 전에 홈페이지에서 보일 모습. 화면 크기에 따라 달라지는 모양까지 같도록 실제 크기의 틀(iframe) 안에 그린다 */
export default function Preview({ item, list, onClose }: { item: Case; list: Case[]; onClose: () => void }) {
  const [view, setView] = useState<"page" | "home">("page");
  const [phone, setPhone] = useState(() => innerWidth < 640);
  const [body, setBody] = useState<HTMLElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const box = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  useEffect(() => {
    const el = box.current!;
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const width = phone ? 390 : 1280;
  const k = Math.min(1, size.w / width);
  // 고치는 사례는 제자리에, 새 사례는 맨 앞에 놓아 본다
  const all = item.id ? list.map((c) => (c.id === item.id ? item : c)) : [item, ...list];
  const home = all.filter((c) => c.show === "home").slice(0, HOME_COUNT);
  const missing = view === "home" && !home.includes(item);

  const tab = (label: string, on: boolean, pick: () => void) => <button type="button" aria-pressed={on} onClick={pick}>{label}</button>;
  return (
    <dialog ref={dialog} className="ad-preview" aria-label="미리보기" onClose={onClose}>
      <header className="ad-top">
        <button type="button" aria-label="닫기" onClick={onClose}><Icon name="close" /></button>
        <div className="ad-tabs">{tab("상세 글", view === "page", () => setView("page"))}{tab("홈 화면", view === "home", () => setView("home"))}</div>
        <div className="ad-tabs">{tab("PC", !phone, () => setPhone(false))}{tab("휴대폰", phone, () => setPhone(true))}</div>
      </header>
      {missing && <p className="ad-tip">{item.show === "home" ? `홈 첫 화면에는 대표 사례가 위에서부터 ${HOME_COUNT}개까지만 나와서 이 사례는 보이지 않아요. '순서 바꾸기'에서 올려 주세요.` : "대표 사례가 아니라서 홈 첫 화면에는 나오지 않아요."}</p>}
      <div className="ad-screen" ref={box}>
        <iframe title="미리보기" srcDoc="<!doctype html><html lang='ko'><head></head><body></body></html>"
          style={{ width, height: k ? size.h / k : 0, transform: `scale(${k}) translateX(-50%)` }}
          onLoad={(e) => {
            const doc = e.currentTarget.contentDocument!;
            document.querySelectorAll("link[rel=stylesheet], style").forEach((s) => doc.head.append(doc.importNode(s, true)));
            const off = doc.createElement("style");
            off.textContent = "a { pointer-events: none; }";
            doc.head.append(off);
            setBody(doc.body);
          }} />
        {body && createPortal(
          <div className="site modern">{view === "page" ? <CaseArticle item={item} image={adminImage} /> : <CasesSection items={home} image={adminImage} />}</div>, body)}
      </div>
    </dialog>
  );
}

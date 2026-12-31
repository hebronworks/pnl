"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { type Case, type Node, plainText, type Show } from "@/lib/cases";
import { lawyers } from "@/lib/firm";
import CaseThumb from "../home/CaseThumb";
import { adminImage, MAX_PHOTOS, type NewImage, PHOTO, shrink, THUMB } from "./api";
import Preview from "./Preview";
import { Icon, type useAsk } from "./ui";
import Writer from "./Writer";

/** 새 글에 미리 깔아 두는 소제목 */
const START: Node[] = ["혹시 이런 상황이신가요?", "어떤 사건이었나요?", "쟁점과 피앤엘의 조력", "결과"].flatMap((text): Node[] => [
  { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] }, { type: "paragraph" },
]);
const SHOWS: [Show, string, string][] = [
  ["home", "홈과 목록", "홈 화면 성공사례에 카드로 나와요"],
  ["list", "목록에만", "'전체 보기'를 눌러야 나와요"],
  ["none", "숨기기", "홈페이지에 나오지 않아요"],
];
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
const filled = (n: Node) => n.type === "image" || Boolean(plainText(n.content));
/** 빈 줄과, 아래에 내용이 없는 소제목은 올리지 않는다 */
const tidy = (body: Node[]) => {
  const all = body.filter(filled);
  return all.filter((n, i) => n.type !== "heading" || (all[i + 1] && all[i + 1].type !== "heading"));
};

type Props = {
  item: Case | null;
  list: Case[];
  busy: boolean;
  say: (text: string, bad?: boolean) => void;
  ask: ReturnType<typeof useAsk>[0];
  onSave: (item: Case, images: NewImage[]) => void;
  onRemove: (item: Case) => void;
  onClose: () => void;
};

export default function Editor({ item, list, busy, say, ask, onSave, onRemove, onClose }: Props) {
  const [f, setF] = useState<Omit<Case, "id" | "body">>(() => ({
    type: item?.type ?? "", result: item?.result ?? "", title: item?.title ?? "",
    date: item ? item.date : today(), thumb: item?.thumb ?? "", show: item?.show ?? "home", lawyers: item?.lawyers ?? [],
  }));
  const [first] = useState<Node[]>(() => (item?.body.length ? item.body : START));
  const [body, setBody] = useState(first);
  const [preview, setPreview] = useState(false);
  // 이미 쓴 카테고리에서 고르거나 새로 적는다
  const kinds = [...new Set(list.map((c) => c.type))];
  const [typing, setTyping] = useState(!kinds.length);
  const [dirty, setDirty] = useState(false);
  const newKind = useRef<HTMLInputElement>(null);

  // 저장하지 않고 창을 닫으면 브라우저가 한 번 물어본다
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (v: Partial<typeof f>) => { setF((p) => ({ ...p, ...v })); setDirty(true); };
  const now: Case = { id: item?.id ?? 0, ...f, body: tidy(body) };
  const firstPhoto = body.find((n) => n.type === "image")?.attrs?.src;
  const missing = !f.title.trim() ? "제목을 적어 주세요" : !f.type.trim() ? "카테고리를 골라 주세요" : "";

  async function close() {
    if (!dirty || (await ask({ title: "저장하지 않고 나갈까요?", text: "지금까지 쓴 내용이 사라져요.", ok: "나가기" }))) onClose();
  }

  async function pickThumb(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { set({ thumb: await shrink(file, THUMB.side) }); } catch (err) { say((err as Error).message, true); }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (missing || busy) return;
    // 새로 고른 사진만 따로 보낸다. 같은 사진을 두 번 쓰면 한 번만 보낸다
    const keys = new Map<string, string>();
    const image = (v: string) => {
      if (!v.startsWith("data:")) return v;
      if (!keys.has(v)) keys.set(v, `new-${keys.size}`);
      return keys.get(v)!;
    };
    const next: Case = { ...now, thumb: image(f.thumb), body: now.body.map((n) => (n.type === "image" ? { ...n, attrs: { src: image(n.attrs!.src!) } } : n)) };
    onSave(next, [...keys].map(([v, key]) => ({ key, data: v.slice(v.indexOf(",") + 1) })));
  }

  return (
    <form onSubmit={submit} noValidate>
      <header className="ad-top">
        <button type="button" aria-label="뒤로" onClick={close}><Icon name="back" /></button>
        <button type="button" className="ad-small" onClick={() => setPreview(true)}>미리보기</button>
      </header>
      <main className="ad-main ad-edit">
        <h1>{item ? "사례 고치기" : "새 사례 올리기"}</h1>

        <section className="ad-card">
          <label className="ad-field">제목<input name="title" maxLength={100} placeholder="예: 도박 빚 90% 탕감 사례" value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
          <div className="ad-field" role="group" aria-label="카테고리">카테고리
            <div className="ad-chips">
              {kinds.map((k) => <button key={k} type="button" aria-pressed={!typing && f.type === k} onClick={() => { setTyping(false); set({ type: k }); }}>{k}</button>)}
              <button type="button" aria-pressed={typing} onClick={() => { setTyping(true); set({ type: "" }); requestAnimationFrame(() => newKind.current?.focus()); }}>+ 새로 만들기</button>
            </div>
            {typing && <input ref={newKind} name="type" maxLength={40} aria-label="새 카테고리" placeholder="예: 개인회생" value={f.type} onChange={(e) => set({ type: e.target.value })} />}
          </div>
          <label className="ad-field">날짜 <i>선택</i><input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>
        </section>

        <section className="ad-card">
          <h2>글과 사진</h2>
          <p className="ad-sub">이름, 회사명, 사건번호처럼 <b>의뢰인을 알아볼 수 있는 정보</b>는 글과 사진에서 지워 주세요.</p>
          <Writer start={first} onChange={(b) => { setBody(b); setDirty(true); }} onError={(m) => say(m, true)} />
          <ul className="ad-notes">
            <li>권장 사진 크기는 <b>{PHOTO.text}</b>예요</li>
            <li>큰 사진은 1MB 이하로 알아서 줄어들어요. {MAX_PHOTOS}장까지 넣을 수 있어요</li>
            <li>비워 둔 제목은 홈페이지에 나오지 않아요</li>
          </ul>
        </section>

        <section className="ad-card">
          <h2>담당 변호사 <i>선택</i></h2>
          <div className="ad-picks">
            {lawyers.map((l) => (
              <label key={l.key}>
                <input type="checkbox" checked={f.lawyers.includes(l.key)} onChange={(e) => set({ lawyers: lawyers.map((x) => x.key).filter((k) => (k === l.key ? e.target.checked : f.lawyers.includes(k))) })} />
                <span className={`ad-face h-face-${l.key}`}><Image src={l.photo} alt="" /></span>
                <span>{l.name}<small>{l.role}</small></span>
                <em><Icon name="check" size={20} /></em>
              </label>
            ))}
          </div>
        </section>

        <section className="ad-card">
          <h2>썸네일</h2>
          <p className="ad-sub">사진을 안 올리면 도장 카드로 보여요.</p>
          <div className="ad-thumb">
            <CaseThumb item={{ type: f.type || "카테고리", result: f.result, thumb: f.thumb }} image={adminImage} />
            <div>
              <label className="ad-field">도장 문구 <i>선택</i><input name="result" maxLength={20} placeholder="예: 탕감률 90%" value={f.result} onChange={(e) => set({ result: e.target.value })} /></label>
              <div className="ad-wrap">
                <label className="ad-small">사진 고르기<input type="file" accept="image/*" onChange={pickThumb} /></label>
                {firstPhoto && firstPhoto !== f.thumb && <button type="button" className="ad-small" onClick={() => set({ thumb: firstPhoto })}>본문 첫 사진 쓰기</button>}
                {f.thumb && <button type="button" className="ad-small" onClick={() => set({ thumb: "" })}>도장 카드로</button>}
              </div>
            </div>
          </div>
          <ul className="ad-notes"><li>권장 사진 크기는 <b>{THUMB.text}</b>이에요</li></ul>
        </section>

        <section className="ad-card">
          <h2>어디에 보일까요?</h2>
          <div className="ad-segment" role="radiogroup" aria-label="보이는 곳">
            {SHOWS.map(([value, label]) => <label key={value}><input type="radio" name="show" checked={f.show === value} onChange={() => set({ show: value })} />{label}</label>)}
          </div>
          <p className="ad-sub ad-after">{SHOWS.find(([v]) => v === f.show)![2]}</p>
        </section>

        {item && <button type="button" className="ad-remove" disabled={busy} onClick={() => onRemove(item)}>이 사례 삭제하기</button>}
      </main>
      <div className="ad-cta"><button type="submit" className="ad-button" disabled={Boolean(missing) || busy}>{busy ? "저장 중" : missing || "저장하기"}</button></div>
      {preview && <Preview item={{ ...now, title: f.title || "제목", type: f.type || "카테고리" }} list={list} onClose={() => setPreview(false)} />}
    </form>
  );
}

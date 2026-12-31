"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { type Case, HOME_COUNT, type Node, plainText } from "@/lib/cases";
import { lawyers } from "@/lib/firm";
import CaseThumb from "../home/CaseThumb";
import { adminImage, MAX_PHOTOS, type NewImage, PHOTO, shrink, THUMB } from "./api";
import Preview from "./Preview";
import { Icon, type useAsk } from "./ui";
import Writer from "./Writer";

const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
const filled = (n: Node) => n.type === "image" || n.type === "horizontalRule" || Boolean(plainText(n.content));
/** 내용 없는 제목은 빼고, 빈 줄은 글과 글 사이에 넣은 것만 남긴다 */
const tidy = (body: Node[]) => {
  const all = body.filter((n, i) => {
    if (n.type !== "heading") return true;
    const next = body.slice(i + 1).find(filled);
    return filled(n) && next && next.type !== "heading";
  });
  const words = (n?: Node) => Boolean(n && filled(n) && !["image", "heading", "horizontalRule"].includes(n.type));
  return all.filter((n, i) => {
    if (filled(n)) return true;
    let prev = i, next = i;
    while (all[prev] && !filled(all[prev])) prev--;
    while (all[next] && !filled(all[next])) next++;
    return n.type === "paragraph" && words(all[prev]) && words(all[next]);
  });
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
  const [first] = useState<Node[]>(() => item?.body ?? []);
  const [body, setBody] = useState(first);
  const [preview, setPreview] = useState(false);
  // 이미 쓴 카테고리에서 고르거나 새로 적는다
  const kinds = [...new Set(list.map((c) => c.type))];
  const [typing, setTyping] = useState(!kinds.length);
  const [dirty, setDirty] = useState(false);
  const newKind = useRef<HTMLInputElement>(null);
  const page = useRef<HTMLElement>(null);
  const title = useRef<HTMLTextAreaElement>(null);

  // 저장하지 않고 창을 닫으면 브라우저가 한 번 물어본다
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (v: Partial<typeof f>) => { setF((p) => ({ ...p, ...v })); setDirty(true); };
  const now: Case = { id: item?.id ?? 0, ...f, body: tidy(body) };
  // 홈 첫 화면에는 위에서부터 HOME_COUNT개만 나온다. 새 글은 맨 위에 놓인다
  const others = list.filter((c) => c.show === "home" && c.id !== item?.id);
  const above = item ? list.slice(0, list.findIndex((c) => c.id === item.id)).filter((c) => c.show === "home").length : 0;
  const homeHelp = above >= HOME_COUNT ? `대표 사례는 ${HOME_COUNT}개까지 나와요. 목록의 '순서 바꾸기'에서 위로 올려야 보여요`
    : others.length >= HOME_COUNT && (!item || item.show !== "home") ? `홈 첫 화면에도 나와요. ${HOME_COUNT}개까지라 맨 아래 대표 사례는 홈에서 빠져요`
    : "홈 첫 화면 성공사례에도 카드로 나와요";
  const missing = !f.title.trim() ? "제목을 입력해 주세요" : !f.type.trim() ? "카테고리를 골라 주세요" : "";

  async function close() {
    if (!dirty || (await ask({ title: "저장하지 않고 나갈까요?", text: "지금까지 쓴 내용이 사라져요.", ok: "나가기" }))) onClose();
  }

  async function putThumb(file?: File) {
    if (!file) return;
    try { set({ thumb: await shrink(file, THUMB.side) }); } catch (err) { say((err as Error).message, true); }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (missing) {
      // 빠뜨린 자리로 데려간다
      const spot = f.title.trim() ? page.current?.querySelector<HTMLElement>(".ad-kind") : title.current;
      spot?.scrollIntoView({ block: "center", behavior: "smooth" });
      if (!f.title.trim()) title.current?.focus({ preventScroll: true });
      else if (typing) newKind.current?.focus({ preventScroll: true });
      return;
    }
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
      <main className="ad-main ad-edit" ref={page}>
        <section className="ad-card ad-post">
          <textarea ref={title} name="title" className="ad-post-title" rows={1} maxLength={100} aria-label="제목" placeholder="제목을 입력하세요" value={f.title}
            onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); page.current?.querySelector<HTMLElement>(".ProseMirror")?.focus(); } }} />
          <Writer start={first} thumb={f.thumb} onChange={(b) => { setBody(b); setDirty(true); }} onThumb={(thumb) => { set({ thumb }); say("썸네일로 정했어요"); }} onError={(m) => say(m, true)} />
        </section>
        <ul className="ad-notes ad-under">
          <li>이름, 회사명, 사건번호처럼 <b>의뢰인을 알아볼 수 있는 정보</b>는 글과 사진에서 지워 주세요</li>
          <li>사진 권장 크기는 <b>{PHOTO.text}</b>예요. 큰 사진은 1MB 이하로 알아서 줄어들고, {MAX_PHOTOS}장까지 넣을 수 있어요</li>
        </ul>

        <section className="ad-card">
          <h2>썸네일</h2>
          <p className="ad-sub">{f.thumb ? "사진 위에 도장 문구가 함께 보여요. 문구를 지우면 사진만 나와요." : "사진이 없으면 카테고리와 도장 문구로 만든 카드가 보여요."}</p>
          <div className="ad-thumb">
            <label className="ad-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); putThumb(e.dataTransfer.files[0]); }}>
              <CaseThumb item={{ type: f.type || "카테고리", result: f.result, thumb: f.thumb }} image={adminImage} />
              <span><Icon name="photo" size={20} />{f.thumb ? "사진 변경" : "사진 추가"}</span>
              <input type="file" accept="image/*" aria-label={f.thumb ? "썸네일 사진 변경" : "썸네일 사진 추가"} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; putThumb(file); }} />
            </label>
            <div>
              <label className="ad-field">도장 문구 <i>선택</i><input name="result" maxLength={20} placeholder="예: 탕감률 90%" value={f.result} onChange={(e) => set({ result: e.target.value })} /></label>
              {f.thumb && <div className="ad-wrap"><button type="button" className="ad-small" data-kind="danger" onClick={() => set({ thumb: "" })}>사진 삭제</button></div>}
              <p className="ad-hint">권장 크기 <b>{THUMB.text}</b><br />본문 사진을 누르고 &apos;썸네일로 쓰기&apos;를 눌러도 돼요</p>
            </div>
          </div>
        </section>

        <section className="ad-card">
          <h2>글 정보</h2>
          <div className="ad-field ad-kind" role="group" aria-label="카테고리">카테고리
            <div className="ad-chips">
              {kinds.map((k) => <button key={k} type="button" aria-pressed={!typing && f.type === k} onClick={() => { setTyping(false); set({ type: k }); }}>{k}</button>)}
              <button type="button" aria-pressed={typing} onClick={() => { setTyping(true); set({ type: "" }); requestAnimationFrame(() => newKind.current?.focus()); }}>+ 새로 만들기</button>
            </div>
            {typing && <input ref={newKind} name="type" maxLength={40} aria-label="새 카테고리" placeholder="예: 개인회생" value={f.type} onChange={(e) => set({ type: e.target.value })} />}
          </div>
          <div className="ad-field" role="group" aria-label="담당 변호사">담당 변호사 <i>선택</i>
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
          </div>
          <label className="ad-field">날짜 <i>선택</i><input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>
        </section>

        <section className="ad-card ad-switches">
          <label>
            <span>홈페이지에 공개하기<small>{f.show === "none" ? "지금은 숨겨져 있어서 아무도 볼 수 없어요" : "'성공사례 전체 보기' 목록에 나와요"}</small></span>
            <input type="checkbox" role="switch" name="public" checked={f.show !== "none"} onChange={(e) => set({ show: e.target.checked ? "home" : "none" })} />
          </label>
          <label data-off={f.show === "none"}>
            <span>대표 사례로 쓰기<small>{homeHelp}</small></span>
            <input type="checkbox" role="switch" name="home" disabled={f.show === "none"} checked={f.show === "home"} onChange={(e) => set({ show: e.target.checked ? "home" : "list" })} />
          </label>
        </section>

        {item && <button type="button" className="ad-remove" disabled={busy} onClick={() => onRemove(item)}>이 사례 삭제하기</button>}
      </main>
      <div className="ad-cta"><button type="submit" className="ad-button" data-kind={missing ? "wait" : undefined} disabled={busy}>{busy ? "저장 중" : missing || "저장하기"}</button></div>
      {preview && <Preview item={{ ...now, title: f.title || "제목", type: f.type || "카테고리" }} list={list} onClose={() => setPreview(false)} />}
    </form>
  );
}

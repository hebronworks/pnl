"use client";

import { useEffect, useRef, useState } from "react";
import { type Case, type Node, plainText, type Show } from "@/lib/cases";
import { lawyers } from "@/lib/firm";
import CaseThumb from "../home/CaseThumb";
import { adminImage, MAX_PHOTOS, type NewImage, PHOTO, shrink, THUMB } from "./api";
import Preview from "./Preview";
import Writer from "./Writer";

/** 새 글에 미리 깔아 두는 소제목 */
const START: Node[] = ["혹시 이런 상황이신가요?", "어떤 사건이었나요?", "쟁점과 피앤엘의 조력", "결과"].flatMap((text): Node[] => [
  { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] }, { type: "paragraph" },
]);
const SHOWS: [Show, string, string][] = [
  ["home", "홈과 성공사례 목록에 보이기", "홈 화면 성공사례에 카드로 나옵니다"],
  ["list", "성공사례 목록에만 보이기", "'전체 보기'를 눌러야 나옵니다"],
  ["none", "숨기기", "홈페이지에 나오지 않습니다"],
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
  onSave: (item: Case, images: NewImage[]) => void;
  onRemove: (item: Case) => void;
  onClose: () => void;
};

export default function Editor({ item, list, busy, onSave, onRemove, onClose }: Props) {
  const [f, setF] = useState<Omit<Case, "id" | "body">>(() => ({
    type: item?.type ?? "", result: item?.result ?? "", title: item?.title ?? "",
    date: item ? item.date : today(), thumb: item?.thumb ?? "", show: item?.show ?? "home", lawyers: item?.lawyers ?? [],
  }));
  const [first] = useState<Node[]>(() => (item?.body.length ? item.body : START));
  const [body, setBody] = useState(first);
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  // 이미 쓴 카테고리에서 고르거나 새로 적는다
  const kinds = [...new Set(list.map((c) => c.type))];
  const [typing, setTyping] = useState(!kinds.length);
  const [dirty, setDirty] = useState(false);
  const form = useRef<HTMLFormElement>(null);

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

  async function pickThumb(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try { set({ thumb: await shrink(file, THUMB.side) }); } catch (err) { setError((err as Error).message); }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.type.trim() || !f.title.trim()) {
      setPreview(false);
      setError("제목과 카테고리를 입력해 주세요.");
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(f.title.trim() ? "[name=type]" : "[name=title]")?.focus());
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
    <form className="a-edit" ref={form} onSubmit={submit} noValidate>
      <button type="button" className="a-back" onClick={() => { if (!dirty || confirm("저장하지 않은 내용이 사라집니다. 나갈까요?")) onClose(); }}>← 목록으로</button>
      <h1>{item ? "사례 고치기" : "새 사례 올리기"}</h1>
      <div className="a-tabs">
        <button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>글쓰기</button>
        <button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>미리보기</button>
      </div>

      {preview && <Preview item={{ ...now, title: f.title || "제목", type: f.type || "카테고리" }} list={list} />}

      <div hidden={preview}>
        <p className="a-warn">이름, 회사명, 사건번호처럼 의뢰인을 알아볼 수 있는 정보는 글과 사진에서 지우고 올려 주세요.</p>
        <div className="a-edit-fields">
          <label>제목<input name="title" maxLength={100} placeholder="예: 도박 빚 90% 탕감 사례" value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
          <div className="a-two">
            {typing
              ? <label>카테고리<input name="type" maxLength={40} placeholder="예: 도박 채무" value={f.type} onChange={(e) => set({ type: e.target.value })} /></label>
              : (
                <label>카테고리
                  <select name="type" value={f.type} onChange={(e) => {
                    if (e.target.value !== "+") return set({ type: e.target.value });
                    setTyping(true);
                    set({ type: "" });
                    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[name=type]")?.focus());
                  }}>
                    <option value="" disabled>골라 주세요</option>
                    {kinds.map((k) => <option key={k}>{k}</option>)}
                    <option value="+">+ 새 카테고리</option>
                  </select>
                </label>
              )}
            <label>날짜 (비워 두어도 됩니다)<input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>
          </div>
        </div>

        <h2>본문</h2>
        <p className="a-hint a-size"><b>권장 사진 크기: {PHOTO.text}</b><br />더 큰 사진은 1MB 이하로 자동으로 줄어듭니다. 한 사례에 {MAX_PHOTOS}장까지 넣을 수 있습니다.</p>
        <Writer start={first} onChange={(b) => { setBody(b); setDirty(true); }} onError={setError} />
        <p className="a-hint">사진을 넣을 자리를 누르고 &apos;사진 넣기&apos;를 누르세요. 여러 장을 한 번에 고르거나, 끌어다 놓아도 됩니다. 내용을 비워 둔 제목은 올라가지 않습니다.</p>

        <h2>담당 변호사</h2>
        <fieldset className="a-pick a-charge">
          {lawyers.map((l) => (
            <label key={l.key}><input type="checkbox" checked={f.lawyers.includes(l.key)} onChange={(e) => set({ lawyers: lawyers.map((x) => x.key).filter((k) => (k === l.key ? e.target.checked : f.lawyers.includes(k))) })} /><span>{l.name}<small>{l.role}</small></span></label>
          ))}
        </fieldset>

        <h2>썸네일</h2>
        <div className="a-thumb">
          <CaseThumb item={{ type: f.type || "카테고리", result: f.result, thumb: f.thumb }} image={adminImage} />
          <div>
            <p>{f.thumb ? "도장 문구를 비우면 사진만 보입니다." : "사진을 고르지 않으면 이렇게 도장 카드로 보입니다."}</p>
            <p><b>권장 사진 크기: {THUMB.text}</b><br />비율이 다르면 가운데를 기준으로 잘립니다.</p>
            <label className="a-stamp">도장 문구<input name="result" maxLength={20} placeholder="예: 탕감률 90%" value={f.result} onChange={(e) => set({ result: e.target.value })} /></label>
            <div className="a-thumb-buttons">
              <label className="a-file">사진 고르기<input type="file" accept="image/*" onChange={pickThumb} /></label>
              {firstPhoto && firstPhoto !== f.thumb && <button type="button" className="a-file" onClick={() => set({ thumb: firstPhoto })}>본문 첫 사진 쓰기</button>}
              {f.thumb && <button type="button" className="a-file" onClick={() => set({ thumb: "" })}>도장 카드로</button>}
            </div>
          </div>
        </div>

        <h2>보이는 곳</h2>
        <fieldset className="a-pick">
          {SHOWS.map(([value, label, help]) => (
            <label key={value}><input type="radio" name="show" checked={f.show === value} onChange={() => set({ show: value })} /><span>{label}<small>{help}</small></span></label>
          ))}
        </fieldset>
      </div>

      <div className="a-save">
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" className="a-primary" disabled={busy}>{busy ? "저장 중…" : "저장하기"}</button>
      </div>
      {item && !preview && <button type="button" className="a-remove" disabled={busy} onClick={() => { if (confirm(`"${item.title}" 사례를 삭제할까요? 되돌릴 수 없습니다.`)) onRemove(item); }}>이 사례 삭제</button>}
    </form>
  );
}

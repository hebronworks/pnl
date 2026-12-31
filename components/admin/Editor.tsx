"use client";

import { useEffect, useRef, useState } from "react";
import { type Block, type Case, caseImage } from "@/lib/cases";
import CaseThumb from "../home/CaseThumb";
import { type NewImage, shrink } from "./api";

type Row = Block & { key: number };
let count = 0;
const row = (b: Block): Row => ({ ...b, key: ++count });

/** 새 글에 미리 깔아 두는 순서 */
const START: Block[] = ["어떤 상황이었나요?", "쟁점과 피앤엘의 조력", "결과", "비슷한 상황이라면"].flatMap((v) => [{ t: "h", v }, { t: "p", v: "" }]);
const names = { h: "소제목", p: "내용", img: "사진" };
const today = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

type Props = {
  item: Case | null;
  busy: boolean;
  onSave: (item: Case, images: NewImage[]) => void;
  onRemove: (item: Case) => void;
  onClose: () => void;
};

export default function Editor({ item, busy, onSave, onRemove, onClose }: Props) {
  const [f, setF] = useState(() => ({
    type: item?.type ?? "", result: item?.result ?? "", title: item?.title ?? "",
    date: item ? item.date : today(), thumb: item?.thumb ?? "", hidden: item?.hidden ?? false,
  }));
  const [rows, setRows] = useState<Row[]>(() => (item?.body.length ? item.body : START).map(row));
  const [error, setError] = useState("");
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
  const edit = (next: (r: Row[]) => Row[]) => { setRows(next); setDirty(true); };
  const swap = (i: number, by: number) => edit((r) => { const n = [...r]; [n[i], n[i + by]] = [n[i + by], n[i]]; return n; });

  async function pick(e: React.ChangeEvent<HTMLInputElement>, use: (url: string) => void) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    setError("");
    try { for (const file of files) use(await shrink(file)); } catch (err) { setError((err as Error).message); }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!f.type.trim() || !f.title.trim()) {
      setError("제목과 상황을 입력해 주세요.");
      form.current?.querySelector<HTMLElement>(f.title.trim() ? "[name=type]" : "[name=title]")?.focus();
      return;
    }
    // 새로 고른 사진만 따로 보낸다
    const images: NewImage[] = [];
    const image = (v: string) => {
      if (!v.startsWith("data:")) return v;
      const key = `new-${images.length}`;
      images.push({ key, data: v.slice(v.indexOf(",") + 1) });
      return key;
    };
    const thumb = image(f.thumb);
    // 내용이 빈 소제목은 올리지 않는다
    const filled = rows.filter((r, i) => r.v.trim() && (r.t !== "h" || (rows[i + 1] && rows[i + 1].t !== "h" && rows[i + 1].v.trim())));
    onSave({ id: item?.id ?? 0, ...f, thumb, body: filled.map(({ t, v }) => ({ t, v: t === "img" ? image(v) : v })) }, images);
  }

  return (
    <form className="a-edit" ref={form} onSubmit={submit} noValidate>
      <button type="button" className="a-back" onClick={() => { if (!dirty || confirm("저장하지 않은 내용이 사라집니다. 나갈까요?")) onClose(); }}>← 목록으로</button>
      <h1>{item ? "사례 고치기" : "새 사례 올리기"}</h1>
      <p className="a-warn">이름, 회사명, 사건번호처럼 의뢰인을 알아볼 수 있는 정보는 글과 사진에서 지우고 올려 주세요.</p>

      <label>제목<input name="title" maxLength={100} placeholder="예: 도박 빚 90% 탕감 사례" value={f.title} onChange={(e) => set({ title: e.target.value })} /></label>
      <div className="a-two">
        <label>상황<input name="type" maxLength={40} placeholder="예: 도박 채무" value={f.type} onChange={(e) => set({ type: e.target.value })} /></label>
        <label>도장 문구<input maxLength={20} placeholder="예: 탕감률 90%" value={f.result} onChange={(e) => set({ result: e.target.value })} /></label>
      </div>
      <label>날짜 (비워 두어도 됩니다)<input type="date" value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>

      <div className="a-thumb">
        <CaseThumb item={{ type: f.type || "상황", result: f.result, thumb: f.thumb }} />
        <div>
          <strong>썸네일</strong>
          <p>사진을 올리지 않으면 왼쪽처럼 자동으로 만들어집니다.</p>
          <label className="a-file">사진 고르기<input type="file" accept="image/*" onChange={(e) => pick(e, (thumb) => set({ thumb }))} /></label>
          {f.thumb && <button type="button" onClick={() => set({ thumb: "" })}>사진 빼기</button>}
        </div>
      </div>

      <h2>본문</h2>
      {rows.map((r, i) => (
        <div className="a-block" key={r.key}>
          <div className="a-block-top">
            <span>{names[r.t]}</span>
            <button type="button" aria-label="위로" disabled={!i} onClick={() => swap(i, -1)}>↑</button>
            <button type="button" aria-label="아래로" disabled={i === rows.length - 1} onClick={() => swap(i, 1)}>↓</button>
            <button type="button" onClick={() => edit((all) => all.filter((x) => x.key !== r.key))}>빼기</button>
          </div>
          {r.t === "img"
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={caseImage(r.v)} alt="" />
            : <textarea data-t={r.t} aria-label={names[r.t]} rows={r.t === "h" ? 1 : 4} placeholder={r.t === "h" ? "소제목" : "내용을 적거나 붙여 넣으세요"} value={r.v}
                onChange={(e) => edit((all) => all.map((x) => (x.key === r.key ? { ...x, v: e.target.value } : x)))} />}
        </div>
      ))}
      <div className="a-add">
        <button type="button" onClick={() => edit((r) => [...r, row({ t: "h", v: "" })])}>+ 소제목</button>
        <button type="button" onClick={() => edit((r) => [...r, row({ t: "p", v: "" })])}>+ 내용</button>
        <label className="a-file">+ 사진<input type="file" accept="image/*" multiple onChange={(e) => pick(e, (v) => edit((r) => [...r, row({ t: "img", v })]))} /></label>
      </div>

      <label className="a-check"><input type="checkbox" checked={f.hidden} onChange={(e) => set({ hidden: e.target.checked })} />홈페이지에서 숨기기</label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="a-save"><button type="submit" className="a-primary" disabled={busy}>{busy ? "저장 중…" : "저장하기"}</button></div>
      {item && <button type="button" className="a-remove" disabled={busy} onClick={() => { if (confirm(`"${item.title}" 사례를 삭제할까요? 되돌릴 수 없습니다.`)) onRemove(item); }}>이 사례 삭제</button>}
    </form>
  );
}

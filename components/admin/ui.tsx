"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const paths = {
  back: "M15 5l-7 7 7 7", next: "M9 5l7 7-7 7", close: "M6 6l12 12M18 6L6 18", check: "M5 12.500l4.500 4.500L19 7.500",
  up: "M6 14.500l6-6 6 6", down: "M6 9.500l6 6 6-6", plus: "M12 5v14M5 12h14", more: "M5 12h.01M12 12h.01M19 12h.01",
  photo: "M4 6.500A1.500 1.500 0 015.500 5h13A1.500 1.500 0 0120 6.500v11a1.500 1.500 0 01-1.500 1.500h-13A1.500 1.500 0 014 17.500zM4.500 16l4.500-4.500 4 4 2.500-2.500 4 4M15.500 9h.01",
  redo: "M16 5l4 4-4 4M20 9H10a5.500 5.500 0 000 11h3", center: "M4 6h16M7 12h10M5 18h14", line: "M4 12h16",
  bullets: "M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01", numbers: "M10 6h10M10 12h10M10 18h10M4 5l1.500-1v5M4 14.500c0-2 3-2 3 0 0 1.500-3 2-3 4h3",
  quote: "M5 5v14M10 8h10M10 12h10M10 16h6", template: "M5 4.500h14v15H5zM8.500 9h7M8.500 13h7M8.500 16.500h4",
  grip: "M5 9h14M5 15h14",
  undo: "M8 5L4 9l4 4M4 9h10a5.500 5.500 0 010 11h-3",
};
export const Icon = ({ name, size = 24 }: { name: keyof typeof paths; size?: number }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3 : 2} strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>
);

export function Badge({ tone = "grey", children }: { tone?: "main" | "grey" | "orange"; children: React.ReactNode }) {
  return <span className="ad-badge" data-tone={tone}>{children}</span>;
}

type Ask = { title: string; text?: string; ok: string; danger?: boolean };
/** 브라우저 기본 창 대신 쓰는 확인 창. const [ask, dialog] = useAsk(); if (await ask({...})) */
export function useAsk() {
  const [now, setNow] = useState<Ask | null>(null);
  const done = useRef<(yes: boolean) => void>(() => {});
  const box = useRef<HTMLDialogElement>(null);
  const ask = useCallback((a: Ask) => new Promise<boolean>((ok) => { done.current = ok; setNow(a); }), []);
  useEffect(() => { if (now) box.current?.showModal(); }, [now]);
  const end = (yes: boolean) => { box.current?.close(); setNow(null); done.current(yes); };
  const dialog = now && (
    <dialog ref={box} className="ad-dialog" onCancel={(e) => { e.preventDefault(); end(false); }} onClick={(e) => { if (e.target === e.currentTarget) end(false); }}>
      <div>
        <h2>{now.title}</h2>
        {now.text && <p>{now.text}</p>}
        <div className="ad-pair">
          <button type="button" className="ad-button" data-kind="light" onClick={() => end(false)}>닫기</button>
          <button type="button" className="ad-button" data-kind={now.danger ? "danger" : undefined} onClick={() => end(true)}>{now.ok}</button>
        </div>
      </div>
    </dialog>
  );
  return [ask, dialog] as const;
}

/** 아래에서 올라오는 메뉴 */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return (
    <dialog ref={box} className="ad-sheet" aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div><h2>{title}</h2>{children}</div>
    </dialog>
  );
}

export type Note = { text: string; bad?: boolean; key: number } | null;
/** 잠깐 떴다 사라지는 안내. 잘못된 내용은 읽을 수 있게 더 오래 둔다 */
export function Toast({ note, onDone }: { note: Note; onDone: () => void }) {
  const end = useRef(onDone);
  useEffect(() => { end.current = onDone; });
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => end.current(), note.bad ? 7000 : 4000);
    return () => clearTimeout(t);
  }, [note]);
  return <div className="ad-toasts" role={note?.bad ? "alert" : "status"}>{note && <p key={note.key} className="ad-toast" data-bad={note.bad}><i>{note.bad ? "!" : <Icon name="check" size={16} />}</i>{note.text}</p>}</div>;
}

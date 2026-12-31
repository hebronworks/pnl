"use client";

import { useEffect, useRef, useState } from "react";
import type { Case } from "@/lib/cases";
import { Badge, Icon } from "./ui";

type Drag = { from: number; to: number; dy: number; height: number };

/** 끌어서 순서를 바꾸는 목록. 끄는 동안에는 모양만 옮기고, 놓을 때 한 번에 바꾼다 */
export default function OrderList({ items, onHome, onMove }: { items: Case[]; onHome: Set<number>; onMove: (from: number, to: number) => void }) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const box = useRef<HTMLOListElement>(null);
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);

  function start(e: React.PointerEvent, from: number) {
    if (e.button || stop.current) return;
    const target = e.target as HTMLElement;
    // 손가락은 손잡이에서만 시작한다. 그래야 목록을 그냥 위아래로 넘길 수 있다
    if (target.closest("button") || (e.pointerType !== "mouse" && !target.closest(".ad-grip"))) return;
    e.preventDefault();
    const rows = [...box.current!.children].map((el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, height: r.height }; });
    const me = rows[from];
    const grab = e.clientY + scrollY;
    let y = e.clientY;
    let now: Drag = { from, to: from, dy: 0, height: me.height };
    let frame = 0;

    const place = () => {
      const last = rows[rows.length - 1];
      const dy = Math.min(last.top + last.height - me.height - me.top, Math.max(rows[0].top - me.top, y + scrollY - grab));
      // 끄는 줄의 가장자리가 옆 줄의 가운데를 넘으면 자리를 바꾼다
      let to = from;
      while (to < rows.length - 1 && me.top + me.height + dy > rows[to + 1].top + rows[to + 1].height / 2) to++;
      while (to > 0 && to <= from && me.top + dy < rows[to - 1].top + rows[to - 1].height / 2) to--;
      now = { from, to, dy, height: me.height };
      setDrag(now);
    };
    // 화면 위아래 끝에 가까이 가면 저절로 넘어간다
    const roll = () => {
      const by = y < 110 ? -9 : y > innerHeight - 130 ? 9 : 0;
      if (by) { const before = scrollY; scrollBy({ top: by, behavior: "instant" }); if (scrollY !== before) place(); }
      frame = requestAnimationFrame(roll);
    };
    const move = (ev: PointerEvent) => { if (ev.pointerId === e.pointerId) { y = ev.clientY; place(); } };
    const end = (keep: boolean) => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("keydown", key);
      stop.current = null;
      setDrag(null);
      if (keep && now.to !== from) onMove(from, now.to);
    };
    const up = (ev: PointerEvent) => { if (ev.pointerId === e.pointerId) end(true); };
    const cancel = () => end(false);
    const key = (ev: KeyboardEvent) => { if (ev.key === "Escape") end(false); };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", cancel);
    addEventListener("keydown", key);
    stop.current = () => end(false);
    setDrag(now);
    frame = requestAnimationFrame(roll);
  }

  const shift = (i: number) => {
    if (!drag) return undefined;
    if (i === drag.from) return { transform: `translateY(${drag.dy}px)` };
    const { from, to, height } = drag;
    if (i > from && i <= to) return { transform: `translateY(${-height}px)` };
    if (i < from && i >= to) return { transform: `translateY(${height}px)` };
    return undefined;
  };

  return (
    <ol className="ad-list ad-order" ref={box} data-dragging={Boolean(drag)}>
      {items.map((c, i) => (
        <li key={c.id} style={shift(i)} data-held={drag?.from === i} onPointerDown={(e) => start(e, i)}>
          <span className="ad-grip" aria-hidden="true"><Icon name="grip" size={22} /></span>
          <strong>{c.title}{onHome.has(c.id) && <Badge tone="main">홈</Badge>}</strong>
          <button type="button" aria-label={`${c.title} 위로`} disabled={!i} onClick={() => onMove(i, i - 1)}><Icon name="up" /></button>
          <button type="button" aria-label={`${c.title} 아래로`} disabled={i === items.length - 1} onClick={() => onMove(i, i + 1)}><Icon name="down" /></button>
        </li>
      ))}
    </ol>
  );
}

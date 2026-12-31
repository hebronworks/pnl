"use client";

import { useEffect, useRef } from "react";
import type { Case } from "@/lib/cases";
import CaseCard from "./CaseCard";

const SPEED = 36; // 1초에 흐르는 거리(px)
const REST = 2500; // 손을 뗀 뒤 다시 흐르기까지(ms)
const MIN_FLOW = 4; // 이보다 적으면 흐르지 않고 나란히 둔다
const MIN_CARDS = 12; // 아주 넓은 화면에서도 끊기지 않을 카드 수

/**
 * 오른쪽에서 왼쪽으로 계속 흐르는 사례 카드.
 * 실제 가로 스크롤을 조금씩 옮기는 방식이라 손으로 밀어 넘길 수도 있다.
 * 마우스를 올리거나 손을 대면 멈추고, '동작 줄이기' 설정이면 흐르지 않는다.
 */
export default function CaseFlow({ items, image }: { items: Case[]; image?: (name: string) => string }) {
  const box = useRef<HTMLDivElement>(null);
  const flows = items.length >= MIN_FLOW;
  const group = flows ? Array.from({ length: Math.ceil(MIN_CARDS / items.length) }, () => items).flat() : items;

  useEffect(() => {
    const el = box.current;
    if (!el || !flows || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, last = 0, pos = el.scrollLeft, over = false, until = 0, seen = false;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const gap = Math.min(now - last, 50);
      last = now;
      if (over || now < until) { pos = el.scrollLeft; return; }
      const start = (el.children[0] as HTMLElement).offsetLeft;
      const width = (el.children[1] as HTMLElement).offsetLeft - start;
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft; // 손으로 옮긴 자리에서 이어 간다
      pos += (SPEED * gap) / 1000;
      if (pos >= start + width) pos -= width; // 두 번째 묶음에 닿으면 같은 모양인 첫 묶음으로 돌아간다
      el.scrollLeft = pos;
    };
    const rest = () => { until = performance.now() + REST; };
    const hold = () => { until = Infinity; };
    const enter = (e: PointerEvent) => { if (e.pointerType === "mouse") over = true; };
    const leave = () => { over = false; };
    const focus = () => { if (el.querySelector(":focus-visible")) over = true; };
    const eye = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === seen) return;
      seen = e.isIntersecting;
      cancelAnimationFrame(frame);
      if (seen) { last = performance.now(); frame = requestAnimationFrame(tick); }
    });
    eye.observe(el);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focusin", focus);
    el.addEventListener("focusout", leave);
    el.addEventListener("touchstart", hold, { passive: true });
    el.addEventListener("touchend", rest);
    el.addEventListener("touchcancel", rest);
    el.addEventListener("wheel", rest, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      eye.disconnect();
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focusin", focus);
      el.removeEventListener("focusout", leave);
      el.removeEventListener("touchstart", hold);
      el.removeEventListener("touchend", rest);
      el.removeEventListener("touchcancel", rest);
      el.removeEventListener("wheel", rest);
    };
  }, [flows, items.length]);

  return (
    <div className="h-flow" ref={box} data-flows={flows} data-rise>
      {(flows ? [0, 1] : [0]).map((copy) => (
        <ul key={copy} aria-hidden={copy > 0 || undefined}>
          {group.map((c, i) => {
            const hidden = copy > 0 || i >= items.length; // 반복된 카드는 화면 낭독기에 한 번만 읽힌다
            return <li key={i} aria-hidden={hidden || undefined}><CaseCard item={c} image={image} hidden={hidden} /></li>;
          })}
        </ul>
      ))}
    </div>
  );
}

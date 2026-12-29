"use client";

import { useEffect, useRef, useState } from "react";
import { selects } from "@/lib/content";

export type Key = keyof typeof selects;
export const keys = Object.keys(selects) as Key[];
type Phase = "idle" | "loading" | "sent" | "failed";

/** 문의를 받는 Apps Script 웹 앱(구글 시트). 환경변수를 넣으면 그 주소를 대신 쓴다. */
const ENDPOINT = process.env.NEXT_PUBLIC_INQUIRY_ENDPOINT || "https://script.google.com/macros/s/AKfycbxQl19Dwfx-9tk1sNHM2rgmXC9zjtWzY04qN81wBPIYRKZEDRiftL3zQKeh_ap1yypS/exec";
const MAX_ATTEMPTS = 5;

// 처리방침을 보고 돌아오거나 스타일을 바꿔도 적은 내용이 남도록 메모리에만 둔다. 새로고침하거나 창을 닫으면 사라진다.
type Draft = { name: string; phone: string; picked: Record<Key, string>; agree: boolean };
const drafts = new Map<string, Draft>();

function formatPhone(input: string) {
  const d = input.replace(/\D/g, "").slice(0, 11);
  if (d.startsWith("02")) {
    if (d.length <= 2) return d;
    const s = d.slice(0, 10);
    return s.length <= 6 ? `02-${s.slice(2)}` : `02-${s.slice(2, -4)}-${s.slice(-4)}`;
  }
  if (d.length <= 3) return d;
  return d.length <= 7 ? `${d.slice(0, 3)}-${d.slice(3)}` : `${d.slice(0, 3)}-${d.slice(3, -4)}-${d.slice(-4)}`;
}

async function getIp() {
  try {
    const res = await fetch("https://api.ipify.org?format=json", { signal: AbortSignal.timeout(3000) });
    return ((await res.json()).ip as string) || "";
  } catch {
    return "";
  }
}

/** 두 스타일의 문의 폼이 함께 쓰는 입력값과 접수 동작 */
export function useInquiry(id: string) {
  const [draft] = useState(() => drafts.get(id));
  const [name, setName] = useState(draft?.name ?? "");
  const [phone, setPhone] = useState(draft?.phone ?? "");
  const [picked, setPicked] = useState<Record<Key, string>>(draft?.picked ?? { asset: "", debt: "", income: "" });
  const [agree, setAgree] = useState(draft?.agree ?? false);
  const [phase, setPhase] = useState<Phase>("idle");
  const attempts = useRef(0);
  const submittedAt = useRef(0);

  useEffect(() => {
    if (phase === "sent") drafts.delete(id);
    else drafts.set(id, { name, phone, picked, agree });
  }, [id, name, phone, picked, agree, phase]);

  // 광고 전환 측정용
  useEffect(() => {
    if (phase !== "sent") return;
    const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
    (w.dataLayer ??= []).push({ event: "inquiry_submit" });
  }, [phase]);

  const tooManyAssets = picked.asset.startsWith("네");
  const loading = phase === "loading";
  const ready = Boolean(name.trim()) && phone.replace(/\D/g, "").length >= 9 && !tooManyAssets && agree;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || loading) return;
    // 연달아 누르거나 계속 실패할 때 같은 문의가 쌓이지 않게 막는다
    if (Date.now() - submittedAt.current < 3000) return;
    if (attempts.current >= MAX_ATTEMPTS) return setPhase("failed");
    submittedAt.current = Date.now();
    attempts.current += 1;
    setPhase("loading");

    const ip = await getIp();
    const params = new URLSearchParams(location.search);
    const page = params.get("utm_source") || document.referrer || "알 수 없음";
    const gclid = params.get("gclid") || "";
    try {
      // Apps Script는 no-cors로만 받을 수 있어 응답 내용을 읽지 못한다. 전송까지만 확인된다.
      await fetch(ENDPOINT, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ name: name.trim(), phone, agree, ...picked, ip, page, gclid }),
        signal: AbortSignal.timeout(30000),
      });
      setPhase("sent");
    } catch {
      setPhase("failed");
    }
  }

  return {
    name, setName, phone, setPhone: (v: string) => setPhone(formatPhone(v)),
    picked, pick: (key: Key, value: string) => setPicked((p) => ({ ...p, [key]: value })),
    agree, setAgree, phase, tooManyAssets, loading, ready, submit,
  };
}

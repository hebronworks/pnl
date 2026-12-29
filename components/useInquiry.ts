"use client";

import { useEffect, useState } from "react";
import { selects } from "@/lib/content";

export type Key = keyof typeof selects;
export const keys = Object.keys(selects) as Key[];

/** 개인정보 동의를 미리 체크해 둘지. 개인정보위 안내서는 기본 체크를 피하라고 하므로 false로 되돌릴 수 있게 둔다. */
const AGREE_BY_DEFAULT = true;

type Phase = "idle" | "loading" | "sent" | "failed";

const ENDPOINT = process.env.NEXT_PUBLIC_INQUIRY_ENDPOINT || "https://script.google.com/macros/s/AKfycbxQl19Dwfx-9tk1sNHM2rgmXC9zjtWzY04qN81wBPIYRKZEDRiftL3zQKeh_ap1yypS/exec";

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

/** 두 스타일의 문의 폼이 함께 쓰는 입력값과 접수 동작 */
export function useInquiry(id: string) {
  const [draft] = useState(() => drafts.get(id));
  const [name, setName] = useState(draft?.name ?? "");
  const [phone, setPhone] = useState(draft?.phone ?? "");
  const [picked, setPicked] = useState<Record<Key, string>>(draft?.picked ?? { asset: "", debt: "", income: "" });
  const [agree, setAgree] = useState(draft?.agree ?? AGREE_BY_DEFAULT);
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => {
    if (phase === "sent") drafts.delete(id);
    else drafts.set(id, { name, phone, picked, agree });
  }, [id, name, phone, picked, agree, phase]);

  const tooManyAssets = picked.asset.startsWith("네");
  const loading = phase === "loading";
  const ready = Boolean(name.trim()) && phone.replace(/\D/g, "").length >= 9 && !tooManyAssets && agree;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || loading) return;
    if (!ENDPOINT) return setPhase("failed");
    setPhase("loading");
    let ip = "";
    try {
      const r = await fetch("https://api.ipify.org?format=json", { signal: AbortSignal.timeout(3000) });
      ip = (await r.json()).ip || "";
    } catch {}
    const params = new URLSearchParams(window.location.search);
    const page = params.get("utm_source") || document.referrer || "알 수 없음";
    const gclid = params.get("gclid") || "";
    try {
      await fetch(ENDPOINT, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ name: name.trim(), phone, ...picked, agree, ip, page, gclid }),
        signal: AbortSignal.timeout(15000),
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

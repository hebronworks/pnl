"use client";
import { useEffect, useRef, useState } from "react";

/* 문의 폼 로직 — 히어로/하단 폼 공용.
 * 엔드포인트: NEXT_PUBLIC_INQUIRY_ENDPOINT 환경변수, 없으면 Apps Script 웹 앱 기본값 사용.
 */
export type InquiryFields = {
  name: string;
  phone: string;
  agree: boolean;
  asset: string;
  debt: string;
  income: string;
};
const ENDPOINT = process.env.NEXT_PUBLIC_INQUIRY_ENDPOINT || "https://script.google.com/macros/s/AKfycbxQl19Dwfx-9tk1sNHM2rgmXC9zjtWzY04qN81wBPIYRKZEDRiftL3zQKeh_ap1yypS/exec";
const OPTIONS: Record<string, string[]> = {
  asset: ["예", "아니오", "잘 모르겠습니다"],
  debt: ["1천만 원 미만", "1천만~3천만 원", "3천만~5천만 원", "5천만~1억 원", "1억 원 이상"],
  income: ["직장인", "자영업자", "프리랜서", "무직", "기타"],
};
export function formatPhone(v: string) {
  const d = v.replace(/[^0-9]/g, "").slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 7) return d.slice(0, 3) + "-" + d.slice(3);
  return d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
}
export function useInquiry() {
  const [fields, setFields] = useState<InquiryFields>({ name: "", phone: "", agree: false, asset: "", debt: "", income: "" });
  const [phase, setPhase] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [attempts, setAttempts] = useState(0);
  const submittedAt = useRef(0);
  const set = (k: keyof InquiryFields, v: string | boolean) =>
    setFields((f) => ({ ...f, [k]: k === "phone" && typeof v === "string" ? formatPhone(v) : v }));
  const tooMany = attempts >= 5;
  const ready =
    fields.name.trim().length >= 2 &&
    fields.phone.replace(/[^0-9]/g, "").length >= 10 &&
    fields.agree &&
    fields.asset && fields.debt && fields.income;
  async function submit() {
    if (!ready || phase === "sending" || tooMany) return;
    if (Date.now() - submittedAt.current < 3000) return;
    submittedAt.current = Date.now();
    setAttempts((a) => a + 1);
    if (!ENDPOINT) {
      console.warn("[inquiry] 엔드포인트가 아직 설정되지 않았습니다.", fields);
      setPhase("error");
      return;
    }
    setPhase("sending");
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
        body: JSON.stringify({ ...fields, ip, page, gclid }),
      });
      setPhase("sent");
    } catch {
      setPhase("error");
    }
  }
  useEffect(() => {
    if (phase !== "sent") return;
    const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({ event: "inquiry_submit" });
  }, [phase]);
  return { fields, set, phase, submit, ready, tooMany, OPTIONS };
}

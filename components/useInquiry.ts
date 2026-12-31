"use client";

import { useEffect, useRef, useState } from "react";
import { selects } from "@/lib/content";
import { BASE } from "@/lib/style";
import { clearScroll, saveScroll } from "@/lib/submitScroll";
import { renewToken, takeToken, tokenProblem } from "@/lib/turnstile";

export type Key = keyof typeof selects;
export const keys = Object.keys(selects) as Key[];

/** 개인정보 동의를 미리 체크해 둘지. 개인정보위 안내서는 기본 체크를 피하라고 하므로 false로 되돌릴 수 있게 둔다. */
const AGREE_BY_DEFAULT = true;

type Phase = "idle" | "loading" | "sent" | "failed" | "fast";

/** 폼이 뜬 뒤 이보다 빨리 제출하면 봇으로 보고 보내지 않는다 */
const MIN_FILL_MS = 2000;

const ENDPOINT = process.env.NEXT_PUBLIC_INQUIRY_ENDPOINT || "https://script.google.com/macros/s/AKfycbw9empd02maUi3hUq2baTOqbMDiYX5lPfB65pmgXpp8PVwj03_Jr8pOe0sIaoWpL0LxcA/exec?site=pnl";

// 처리방침을 보고 돌아오거나 스타일을 바꿔도 적은 내용이 남도록 메모리에만 둔다. 새로고침하거나 창을 닫으면 사라진다.
type Draft = { name: string; phone: string; picked: Record<Key, string>; agree: boolean };
const drafts = new Map<string, Draft>();

/** 자릿수가 모자라거나 0000-0000처럼 같은 숫자만 이어지면 실제 번호로 보지 않는다 */
export function validPhone(input: string) {
  const d = input.replace(/\D/g, "");
  return d.length >= 9 && d.startsWith("0") && !/(\d)\1{6,}/.test(d);
}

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

/** 접속 IP (스팸 확인용). 못 가져와도 접수는 진행한다 */
async function getIp(): Promise<string> {
  try {
    const res = await fetch("https://api.ipify.org?format=json", { signal: AbortSignal.timeout(3000) });
    return (await res.json()).ip || "";
  } catch {
    return "";
  }
}

/** 메인 홈페이지에서 문의를 남긴 자리. 예: 메인 홈페이지, 성공사례 3번 */
function place() {
  const id = location.pathname.match(/\/case\/(\d+)/)?.[1];
  if (id) return `성공사례 ${id}번`;
  return /\/cases/.test(location.pathname) ? "성공사례 목록" : "메인 홈페이지";
}

/**
 * 앱스 스크립트로 보내고 시트에 저장됐는지 돌려준다.
 * 응답을 읽지 못하는 환경이면 읽지 않는 방식으로 한 번 더 보낸다. 같은 문의는 스크립트가 10분 동안 한 번만 저장한다.
 */
async function send(body: string): Promise<boolean> {
  const post = (mode: RequestMode) => fetch(ENDPOINT, {
    method: "POST",
    mode,
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body,
    signal: AbortSignal.timeout(20000),
  });
  try {
    const res = await post("cors");
    return (await res.json()).ok === true;
  } catch (e) {
    if (e instanceof DOMException) throw e; // 시간 초과
    await post("no-cors");
    return true;
  }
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

  const startedAt = useRef(0);
  /** 사람에게 안 보이는 칸. 채워져 있으면 봇이다 */
  const trap = useRef<HTMLInputElement>(null);
  useEffect(() => {
    startedAt.current = Date.now();
    // 완료 화면에서 뒤로 왔을 때 '전송 중'으로 멈춰 있지 않게 한다
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setPhase("idle");
      clearScroll();
    };
    addEventListener("pageshow", onShow);
    return () => removeEventListener("pageshow", onShow);
  }, []);

  const tooManyAssets = picked.asset.startsWith("네");
  const loading = phase === "loading";
  const ready = Boolean(name.trim()) && validPhone(phone) && !tooManyAssets && agree;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || loading) return;
    if (trap.current?.value) return setPhase("sent"); // 봇: 보내지 않고 완료 주소(전환 집계)로도 넘기지 않는다
    if (Date.now() - startedAt.current < MIN_FILL_MS) return setPhase("fast");
    if (!ENDPOINT) return setPhase("failed");
    setPhase("loading");
    const [ip, token] = await Promise.all([getIp(), takeToken()]);
    const params = new URLSearchParams(window.location.search);
    const from = params.get("utm_source") || document.referrer || "알 수 없음";
    // 시트의 유입 칸에서 랜딩(hsps 번호)과 구분되도록 메인 홈페이지에서 온 문의라고 적는다
    const page = /hsps\d/.test(location.pathname) ? from : `${from} | ${place()}`;
    const gclid = params.get("gclid") || "";
    try {
      const style = location.pathname.match(/hsps(\d)/)?.[1] ?? "";
      const saved = await send(JSON.stringify({ name: name.trim(), phone, ...picked, agree, ip, page, gclid, style, token, botError: token ? "" : tokenProblem() }));
      renewToken();
      if (!saved) return setPhase("failed");
      setName("");
      setPhone("");
      setPicked({ asset: "", debt: "", income: "" });
      setAgree(AGREE_BY_DEFAULT);
      saveScroll();
      location.assign(`${BASE}/submit`);
    } catch {
      renewToken();
      setPhase("failed");
    }
  }

  return {
    name, setName, phone, setPhone: (v: string) => setPhone(formatPhone(v)),
    picked, pick: (key: Key, value: string) => setPicked((p) => ({ ...p, [key]: value })),
    agree, setAgree, trap, phase, tooManyAssets, loading, ready, submit,
  };
}

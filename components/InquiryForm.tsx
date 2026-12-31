"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PHONE, selects } from "@/lib/content";
import { prepareTurnstile } from "@/lib/turnstile";
import { Check, Chevron } from "./icons";
import { type Key, keys, useInquiry, validPhone } from "./useInquiry";

export default function InquiryForm({ id, subtitle }: { id: string; subtitle: string }) {
  const { name, setName, phone, setPhone, picked, pick, agree, setAgree, trap, phase, tooManyAssets, loading, ready, submit } = useInquiry(id);
  const [sheet, setSheet] = useState<Key>("asset");
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const done = useRef<HTMLDivElement>(null);

  // 제출 버튼은 늘 켜 두고, 빠진 칸이 있으면 그 칸으로 데려가 알려 준다
  const missing = {
    agree: !agree && "개인정보 처리방침에 동의해주세요",
    name: !name.trim() && "성함을 입력해주세요",
    phone: !validPhone(phone) && (phone.replace(/\D/g, "").length < 9 ? "연락처를 끝까지 입력해주세요" : "연락처를 확인해주세요"),
  };
  function onSubmit(e: React.FormEvent) {
    if (ready) return submit(e);
    e.preventDefault();
    setTried(true);
    const first = missing.agree ? "agree" : missing.name ? "name" : missing.phone ? "phone" : "asset";
    form.current?.querySelector<HTMLElement>(`[data-key="${first}"]`)?.focus();
  }

  // 접수되면 폼이 짧아져 완료 문구가 화면 밖으로 밀리므로 다시 맞춘다
  useEffect(() => {
    if (phase === "sent") done.current?.scrollIntoView({ behavior: "instant", block: "center" });
  }, [phase]);

  if (phase === "sent") {
    return (
      <div className="sent" role="status" ref={done}>
        <span className="sent-mark"><Check /></span>
        <h2>문의가 접수되었습니다.<br />빠르게 연락드리겠습니다.</h2>
      </div>
    );
  }

  return (
    <>
      <form className="form" ref={form} onFocus={prepareTurnstile} onSubmit={onSubmit} noValidate>
        <div className="head">
          <p>{subtitle}</p>
          <h2>문의를 남겨주시면<br />빠르게 연락드리겠습니다.</h2>
        </div>
        <div className="agree">
          <label><input type="checkbox" data-key="agree" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span className="check"><Check /></span>개인정보 처리방침에 동의합니다.</label>
          <Link href="/privacy">[자세히 보기]</Link>
          {tried && missing.agree && <p className="error" role="alert">{missing.agree}</p>}
        </div>
        <label className="field">성함 *
          <input required data-key="name" data-error={tried && Boolean(missing.name)} autoComplete="name" placeholder="성함을 입력해주세요" value={name} onChange={(e) => setName(e.target.value)} />
          {tried && missing.name && <span className="error" role="alert">{missing.name}</span>}
        </label>
        <label className="field">연락처 *
          <input required data-key="phone" data-error={tried && Boolean(missing.phone)} type="tel" placeholder="전화번호를 입력해주세요" inputMode="numeric" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          {tried && missing.phone && <span className="error" role="alert">{missing.phone}</span>}
        </label>
        {keys.map((key) => {
          const error = key === "asset" && tooManyAssets;
          const value = error ? "네" : picked[key] || "선택해주세요";
          return (
            <div className="field" key={key}>{selects[key].label}
              <button type="button" className="press" data-key={key} data-empty={!picked[key]} data-error={error} aria-haspopup="dialog" aria-label={`${selects[key].label}, ${value}`}
                onClick={() => { setSheet(key); dialog.current?.showModal(); }}>
                {value}<Chevron />
              </button>
              {error && <p className="error" role="status">채무보다 재산이 많으면 진행이 불가능합니다</p>}
            </div>
          );
        })}
        <div className="trap" aria-hidden="true">
          <input ref={trap} type="text" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {phase === "fast" && <p className="error" role="alert">잠시 후 다시 제출해 주세요.</p>}
        {phase === "failed" && (
          <p className="error" role="alert">지금은 온라인으로 접수할 수 없습니다. <a href={`tel:${PHONE}`}>{PHONE}</a>로 전화해 주세요.</p>
        )}
        <button type="submit" className="button press" disabled={loading} data-loading={loading} aria-label="문의 제출" aria-busy={loading}>
          {loading ? <span className="dots"><i /><i /><i /></span> : "문의 제출"}
        </button>
        <div className="notice">
          <h3>유의사항</h3>
          <p>※ 2,000만원 미만 채무액 불가</p>
          <p>※ 채무보다 재산이 많으면 불가</p>
          <p>※ 개인회생 월소득 150만원 이상부터 가능<br />(150만원 미만도 파산은 가능)</p>
        </div>
      </form>

      <dialog ref={dialog} className="sheet" aria-label={selects[sheet].label} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div>
          <span className="grabber" aria-hidden="true" />
          <h3>{selects[sheet].label}</h3>
          {selects[sheet].options.map((option) => (
            <button key={option} type="button" className="row" aria-pressed={picked[sheet] === option}
              onClick={() => { pick(sheet, option); dialog.current?.close(); }}>
              {option}<Check />
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}

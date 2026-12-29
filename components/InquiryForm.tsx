"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PHONE, selects } from "@/lib/content";
import { Check, Chevron } from "./icons";
import { type Key, keys, useInquiry } from "./useInquiry";

export default function InquiryForm({ id, subtitle }: { id: string; subtitle: string }) {
  const { name, setName, phone, setPhone, picked, pick, agree, setAgree, phase, tooManyAssets, loading, ready, submit } = useInquiry(id);
  const [sheet, setSheet] = useState<Key>("asset");
  const dialog = useRef<HTMLDialogElement>(null);
  const done = useRef<HTMLDivElement>(null);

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
      <form className="form" onSubmit={submit}>
        <div className="head">
          <p>{subtitle}</p>
          <h2>문의를 남겨주시면<br />빠르게 연락드리겠습니다.</h2>
        </div>
        <div className="agree">
          <label><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span className="check"><Check /></span>개인정보 처리방침에 동의합니다.</label>
          <Link href="/privacy">[자세히 보기]</Link>
        </div>
        <label className="field">성함 *
          <input required autoComplete="name" placeholder="성함을 입력해주세요" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">연락처 *
          <input required type="tel" placeholder="전화번호를 입력해주세요" inputMode="numeric" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        {keys.map((key) => {
          const error = key === "asset" && tooManyAssets;
          const value = error ? "네" : picked[key] || "선택해주세요";
          return (
            <div className="field" key={key}>{selects[key].label}
              <button type="button" className="press" data-empty={!picked[key]} data-error={error} aria-haspopup="dialog" aria-label={`${selects[key].label}, ${value}`}
                onClick={() => { setSheet(key); dialog.current?.showModal(); }}>
                {value}<Chevron />
              </button>
              {error && <p className="error" role="status">채무보다 재산이 많으면 진행이 불가능합니다</p>}
            </div>
          );
        })}
        {phase === "failed" && (
          <p className="error" role="alert">지금은 온라인으로 접수할 수 없습니다. <a href={`tel:${PHONE}`}>{PHONE}</a>로 전화해 주세요.</p>
        )}
        <button type="submit" className="button press" disabled={!ready || loading} data-loading={loading} aria-label="문의 제출" aria-busy={loading}>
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

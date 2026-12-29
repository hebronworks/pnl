"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PHONE, selects } from "@/lib/content";
import { Check } from "../icons";
import { keys, useInquiry } from "../useInquiry";

const TOTAL = keys.length + 1;
// 처리방침에 다녀와도 보던 단계에서 이어진다
const lastStep = new Map<string, number>();

/** 한 화면에 질문 하나씩 묻는 문의 폼 */
export default function Funnel({ id }: { id: string }) {
  const { name, setName, phone, setPhone, picked, pick, agree, setAgree, phase, tooManyAssets, loading, ready, submit } = useInquiry(id);
  const [step, setStep] = useState(() => lastStep.get(id) ?? 0);
  const [back, setBack] = useState(false);
  const moved = useRef(false);
  const title = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    lastStep.set(id, step);
    if (moved.current) title.current?.focus({ preventScroll: true });
  }, [id, step]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function go(next: number) {
    clearTimeout(timer.current);
    moved.current = true;
    setBack(next < step);
    setStep(next);
  }

  if (phase === "sent") {
    return (
      <div className="funnel sent" role="status">
        <span className="sent-mark"><Check /></span>
        <h3>문의가 접수되었습니다.<br />빠르게 연락드리겠습니다.</h3>
      </div>
    );
  }

  const key = keys[step];
  return (
    <form className="funnel" onSubmit={submit}>
      <div className="funnel-bar" role="progressbar" aria-label="문의 작성 단계" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1}>
        <span style={{ width: `${((step + 1) / TOTAL) * 100}%` }} />
      </div>
      <div className="funnel-step" key={step} data-back={back}>
        {key ? (
          <>
            <h3 ref={title} tabIndex={-1}>{selects[key].label}</h3>
            <div className="funnel-options">
              {selects[key].options.map((option) => (
                <button key={option} type="button" className="press" aria-pressed={picked[key] === option}
                  onClick={() => {
                    pick(key, option);
                    clearTimeout(timer.current);
                    if (!option.startsWith("네")) timer.current = setTimeout(() => go(step + 1), 260);
                  }}>
                  {option.startsWith("네") ? "네" : option}<Check />
                </button>
              ))}
            </div>
            {key === "asset" && tooManyAssets && <p className="error" role="status">채무보다 재산이 많으면 진행이 불가능합니다</p>}
          </>
        ) : (
          <>
            <h3 ref={title} tabIndex={-1}>연락드릴 곳을 알려주세요</h3>
            <label className="field">성함 *
              <input required autoComplete="name" placeholder="성함을 입력해주세요" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="field">연락처 *
              <input required type="tel" placeholder="전화번호를 입력해주세요" inputMode="numeric" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </label>
            <div className="agree">
              <label><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span className="check"><Check /></span>개인정보 처리방침에 동의합니다.</label>
              <Link href="/privacy">[자세히 보기]</Link>
            </div>
            {tooManyAssets && <p className="error" role="status">채무보다 재산이 많으면 진행이 불가능합니다</p>}
            {phase === "failed" && (
              <p className="error" role="alert">지금은 온라인으로 접수할 수 없습니다. <a href={`tel:${PHONE}`}>{PHONE}</a>로 전화해 주세요.</p>
            )}
            <button type="submit" className="button press" disabled={!ready || loading} data-loading={loading} aria-label="문의 제출" aria-busy={loading}>
              {loading ? <span className="dots"><i /><i /><i /></span> : "문의 제출"}
            </button>
          </>
        )}
      </div>
      <div className="funnel-nav">
        {step > 0 ? <button type="button" onClick={() => go(step - 1)}>이전</button> : <span />}
        <span aria-hidden="true">{step + 1} / {TOTAL}</span>
        {key ? <button type="button" disabled={key === "asset" && tooManyAssets} onClick={() => go(step + 1)}>{picked[key] ? "다음" : "건너뛰기"}</button> : <span />}
      </div>
    </form>
  );
}

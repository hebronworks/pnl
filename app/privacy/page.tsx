import type { Metadata } from "next";
import BackLink from "@/components/BackLink";
import { privacy } from "@/lib/privacy";

export const metadata: Metadata = { title: "개인정보 처리방침·면책약관 | 법무법인 피앤엘" };

export default function PrivacyPage() {
  return (
    <div className="page">
      <header className="header policy-header">
        <BackLink className="policy-back press" aria-label="이전으로">
          <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
        </BackLink>
        <div className="logo">개인정보 처리방침 | 면책약관</div>
      </header>
      <main className="policy">
        {privacy.map(([Tag, text], i) => <Tag key={i}>{text}</Tag>)}
        <BackLink className="button press">이전으로 돌아가기</BackLink>
      </main>
    </div>
  );
}

import Image from "next/image";
import Link from "next/link";
import photo from "@/assets/lee-haewon.webp";
import { career, cases, faqs, PHONE, situations, solutions } from "@/lib/content";
import Accordion from "../Accordion";
import BottomCta from "../BottomCta";
import CountUp from "../CountUp";
import HeroVideo from "../HeroVideo";
import RiseOnView from "../RiseOnView";
import Funnel from "./Funnel";

const half = Math.ceil(cases.length / 2);
const rows = [cases.slice(0, half), cases.slice(half)];

function Inquiry({ id, subtitle }: { id: string; subtitle: string }) {
  return (
    <>
      <p className="t-eyebrow" data-rise>{subtitle}</p>
      <h2>문의를 남겨주시면<br />빠르게 연락드리겠습니다.</h2>
      <div className="t-form" data-rise><Funnel id={id} /></div>
      <div className="t-notice" data-rise>
        <h3>유의사항</h3>
        <ul>
          <li>2,000만원 미만 채무액 불가</li>
          <li>채무보다 재산이 많으면 불가</li>
          <li>개인회생 월소득 150만원 이상부터 가능<br />(150만원 미만도 파산은 가능)</li>
        </ul>
      </div>
    </>
  );
}

/** 스타일 2: 토스 디자인 시스템으로 다시 짠 모양. 내용과 섹션 순서는 스타일 1과 같다. */
export default function TossPage() {
  return (
    <div className="page toss">
      <header className="t-header">
        <div className="logo">법무법인 피앤엘</div>
        <a className="press" href="#form">문의하기</a>
      </header>

      <main>
        <section className="t-hero">
          <h1>원금<br />최대 <em><CountUp to={90} />%</em> 탕감,</h1>
          <p className="t-hero-sub">합법적으로 빚을 없앨 수 있습니다.</p>
          <div className="t-video"><HeroVideo /><p>합리적이고 전문적인 회생파산 도움,<br />접수되는 즉시 추심 전화가 멈춥니다.</p></div>
          <a className="button press" href="#form">문의 남기기</a>
        </section>

        <section className="t-section">
          <h2>지금, 어떤 상황에<br />처해 계신가요?</h2>
          <Accordion name="situations" items={situations} />
        </section>

        <section className="t-section t-dark t-cases">
          <p className="t-eyebrow" data-rise>의뢰인을 위한 최적의 솔루션</p>
          <h2>수 많은 사례를<br />보유하고 있습니다.</h2>
          <div className="t-tickers" data-rise>
            {rows.map((row, r) => (
              <div className="t-ticker" key={r}>
                {[0, 1, 2, 3].map((copy) => (
                  <ul key={copy} aria-hidden={copy > 0 || undefined}>
                    {row.map((c) => <li key={c.type}><span>{c.type}</span><strong>{c.result}</strong></li>)}
                  </ul>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="t-section t-grey" id="form" data-form>
          <Inquiry id="first" subtitle="법원 접수만 되어도 추심이 중단됩니다." />
        </section>

        <section className="t-section t-profile">
          <h2>회생파산 파트너<br />법무법인 피앤엘</h2>
          <div className="t-card" data-rise>
            <div className="t-photo"><Image src={photo} alt="이해원 대표 변호사" /></div>
            <div className="t-name"><span>대표 변호사</span><h3>이해원</h3></div>
          </div>
          <ul className="t-career">{career.map((c) => <li key={c} data-rise>{c}</li>)}</ul>
        </section>

        <section className="t-section t-solution">
          <h2>의뢰인을 위한<br />최적의 솔루션</h2>
          <ol>
            {solutions.map((s, i) => <li key={s} data-rise><strong>{`0${i + 1}`}</strong><p>{s}</p></li>)}
          </ol>
        </section>

        <section className="t-section t-faq">
          <h2>자주 묻는 질문</h2>
          <Accordion name="faqs" items={faqs} />
        </section>

        <section className="t-section t-grey" data-form>
          <Inquiry id="second" subtitle="신속한 대응이 필요합니다." />
        </section>

        <section className="t-section t-dark t-closing">
          <p data-rise>의뢰인의 새로운<br />시작을 위해<br />최선을 다하겠습니다.</p>
        </section>
      </main>

      <footer className="t-footer">
        <strong>법무법인 피앤앨</strong>
        <p>대표변호사 이재윤 | 서울 서초구 반포대로26길 15 3층(리우빌딩) | 광고책임변호사 이재윤 | <span>사업자등록번호 651-86-03279</span></p>
        <strong>피앤앨 문의방법</strong>
        <p>평일: 10:00- 18:00 점심: 12:00 - 13:00<br />전국 대표번호: <a href={`tel:${PHONE}`}>{PHONE}</a><br />E-MAIL: <a href="mailto:pnl@lawfirmpnl.co.kr">pnl@lawfirmpnl.co.kr</a></p>
        <p><Link href="/privacy">개인정보 처리방침 | 면책약관</Link></p>
        <p>© 2024. P&amp;L LAW. All rights reserved.</p>
      </footer>

      <BottomCta />
      <RiseOnView />
    </div>
  );
}

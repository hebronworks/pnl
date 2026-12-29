import Image from "next/image";
import photo from "@/assets/lee-haewon.webp";
import Accordion from "@/components/Accordion";
import BottomCta from "@/components/BottomCta";
import CountUp from "@/components/CountUp";
import HeroVideo from "@/components/HeroVideo";
import InquiryForm from "@/components/InquiryForm";
import RiseOnView from "@/components/RiseOnView";
import SolutionArt from "@/components/SolutionArt";
import { career, cases, faqs, PHONE, PRIVACY_URL, situations, solutions } from "@/lib/content";

export default function Page() {
  return (
    <div className="page">
      <header className="header">
        <div className="logo">법무법인 피앤엘</div>
        <a className="header-cta press" href="#form"><span>문의하기</span></a>
      </header>

      <main>
        <section className="section hero">
          <HeroVideo />
          <div>
            <h1><em>원금 최대 <CountUp to={90} />% 탕감,</em><br />합법적으로 빚을 없앨 수 있습니다.</h1>
            <p className="lead">합리적이고 전문적인 회생파산 도움,<br />접수되는 즉시 추심 전화가 멈춥니다.</p>
          </div>
          <a className="button press" href="#form" data-hide-cta>문의 남기기</a>
        </section>

        <section className="section situation">
          <h2 data-rise>지금, 어떤 상황에 처해 계신가요?</h2>
          <Accordion items={situations} />
        </section>

        <section className="section cases">
          <div className="head">
            <p>의뢰인을 위한 최적의 솔루션</p>
            <h2 data-rise>수 많은 사례를 보유하고 있습니다.</h2>
          </div>
          <div className="ticker">
            {[false, true].map((copy) => (
              <ul key={String(copy)} aria-hidden={copy || undefined}>
                {cases.map((c) => (
                  <li key={c.type}><span>{c.type}</span><strong>{c.result}</strong></li>
                ))}
              </ul>
            ))}
          </div>
        </section>

        <section className="section" id="form" data-hide-cta>
          <InquiryForm subtitle="법원 접수만 되어도 추심이 중단됩니다." />
        </section>

        <section className="section profile">
          <h2 data-rise>회생파산 파트너<br />법무법인 피앤엘</h2>
          <div className="profile-card" data-rise>
            <div className="photo"><Image src={photo} alt="이해원 대표 변호사" /></div>
            <div className="profile-info">
              <h3>이 해 원 <span>대표 변호사</span></h3>
              <ul>{career.map((c) => <li key={c}>{c}</li>)}</ul>
            </div>
          </div>
        </section>

        <section className="section">
          <h2 data-rise>의뢰인을 위한 최적의 솔루션</h2>
          <ol className="solutions">
            {solutions.map((s, i) => (
              <li key={s} data-rise>
                <strong>{`0${i + 1}`}</strong>
                <p>{s}</p>
                <SolutionArt index={i} />
              </li>
            ))}
          </ol>
        </section>

        <section className="section grey">
          <h2 data-rise>자주 묻는 질문</h2>
          <Accordion items={faqs} />
        </section>

        <section className="section" data-hide-cta>
          <InquiryForm subtitle="신속한 대응이 필요합니다." />
        </section>

        <section className="closing">
          <p data-rise>의뢰인의 새로운 시작을 위해<br />최선을 다하겠습니다.</p>
        </section>
      </main>

      {/* 푸터 내용은 추후 변경 예정 */}
      <footer className="footer">
        <div>
          <strong>법무법인 피앤앨</strong>
          <p>대표변호사 이재윤 | 서울 서초구 반포대로26길 15 3층(리우빌딩) | 광고책임변호사 이재윤</p>
          <a className="footer-link" href={PRIVACY_URL}>개인정보 처리방침 | 면책약관</a>
        </div>
        <div>
          <strong>피앤앨 문의방법</strong>
          <p>평일: 10:00- 18:00 점심: 12:00 - 13:00</p>
          <p>전국 대표번호: <a href={`tel:${PHONE}`}>{PHONE}</a></p>
          <p>E-MAIL: <a href="mailto:pnl@lawfirmpnl.co.kr">pnl@lawfirmpnl.co.kr</a></p>
        </div>
        <p>© 2024. P&amp;L LAW. All rights reserved.</p>
      </footer>

      <BottomCta />
      <RiseOnView />
    </div>
  );
}

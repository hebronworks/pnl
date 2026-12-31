import Image from "next/image";
import Link from "next/link";
import poster from "@/assets/home-hero-poster.jpg";
import { cases } from "@/lib/cases";
import { faqs, PHONE, situations, solutions } from "@/lib/content";
import { ADDRESS, ADDRESS_DETAIL, EMAIL, FAX, lawyers, maps } from "@/lib/firm";
import Accordion from "../Accordion";
import CountUp from "../CountUp";
import ExpertBadge from "../ExpertBadge";
import HeroVideo from "../HeroVideo";
import InquiryForm from "../InquiryForm";
import RiseOnView from "../RiseOnView";
import CaseGrid from "./CaseGrid";
import HomeFooter from "./HomeFooter";
import HomeHeader from "./HomeHeader";
import RememberPage from "./RememberPage";
import StickyCta from "./StickyCta";

/** 홈에 보일 사례 카드 수. 나머지는 /cases 에서 본다 */
const SHOWN = 8;

export default function HomePage() {
  return (
    <div className="site modern">
      <HomeHeader overlay />
      <main>
        <section className="h-hero">
          <HeroVideo src="/home-hero.mp4" poster={poster.src} />
          <div className="h-wrap">
            <p className="h-eyebrow">법무법인 피앤엘 회생파산센터</p>
            <h1>원금 최대 <em><CountUp to={90} />%</em> 탕감,<br />합법적으로 빚을<br className="h-m" /> 없앨 수 있습니다.</h1>
            <p className="h-lead">합리적이고 전문적인 회생파산 도움,<br />접수되는 즉시 추심 전화가 멈춥니다.</p>
            <div className="h-actions">
              <a className="press" href="#form">문의 남기기</a>
              <Link className="press" href="/cases">성공사례 보기</Link>
            </div>
          </div>
        </section>

        <section className="h-section">
          <div className="h-wrap h-split">
            <h2>지금, 어떤 상황에<br />처해 계신가요?</h2>
            <Accordion name="home-situations" items={situations} />
          </div>
        </section>

        {cases.length > 0 && (
          <section className="h-section h-black h-list" id="cases">
            <div className="h-wrap">
              <p className="h-eyebrow" data-rise>의뢰인을 위한 최적의 솔루션</p>
              <h2>수많은 사례를<br className="h-m" /> 보유하고 있습니다.</h2>
            </div>
            <div className="h-ticker" data-rise>
              {[0, 1, 2, 3].map((copy) => (
                <ul key={copy} aria-hidden={copy > 0 || undefined}>
                  {cases.slice(0, 12).map((c) => <li key={c.id}><span>{c.type}</span><strong>{c.result}</strong></li>)}
                </ul>
              ))}
            </div>
          </section>
        )}

        {cases.length > 0 && (
          <section className="h-section">
            <div className="h-wrap">
              <div className="h-head">
                <h2>피앤엘이 함께한<br className="h-m" /> 성공사례</h2>
                <Link href="/cases">전체 보기 →</Link>
              </div>
              <CaseGrid items={cases.slice(0, SHOWN)} />
            </div>
          </section>
        )}

        <section className="h-section h-grey" id="form" data-form>
          <div className="h-wrap"><InquiryForm id="home-first" subtitle="법원 접수만 되어도 추심이 중단됩니다." /></div>
        </section>

        <section className="h-section" id="lawyers">
          <div className="h-wrap">
            <h2>회생파산 파트너<br className="h-m" /> 법무법인 피앤엘</h2>
            <div className="h-lawyers">
              {lawyers.map((l) => (
                <article key={l.key} className={`h-lawyer h-${l.key}`} data-rise>
                  <Image src={l.photo} alt={`${l.name} ${l.role}`} />
                  <div className="h-name"><h3>{l.name}</h3><p>{l.role}</p>{l.expert && <ExpertBadge />}</div>
                  <ul>{l.career.map((c) => <li key={c}>{c}</li>)}</ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="h-section h-tight">
          <div className="h-wrap">
            <h2>의뢰인을 위한<br className="h-m" /> 최적의 솔루션</h2>
            <ol className="h-solutions">
              {solutions.map((s, i) => <li key={s} data-rise><strong>{`0${i + 1}`}</strong><p>{s}</p></li>)}
            </ol>
          </div>
        </section>

        <section className="h-section h-tight" id="faq">
          <div className="h-wrap h-split">
            <h2>자주 묻는 질문</h2>
            <Accordion name="home-faqs" items={faqs} />
          </div>
        </section>

        <section className="h-section h-grey" data-form>
          <div className="h-wrap"><InquiryForm id="home-second" subtitle="신속한 대응이 필요합니다." /></div>
        </section>

        <section className="h-section h-black h-closing">
          <p className="h-wrap" data-rise>의뢰인의 새로운 시작을 위해<br />최선을 다하겠습니다.</p>
        </section>

        <section className="h-section" id="location">
          <div className="h-wrap">
            <h2>오시는 길</h2>
            <div className="h-location">
              <div className="h-map">
                <iframe src={maps.embed} title="법무법인 피앤엘 위치 지도" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              </div>
              <div>
                <p className="h-address">{ADDRESS}<br />{ADDRESS_DETAIL}</p>
                <dl>
                  <div><dt>대중교통</dt><dd>2·3호선 서초역, 교대역에서 도보 5분</dd></div>
                  <div><dt>주차</dt><dd>건물 내 주차장 이용 가능</dd></div>
                  <div><dt>상담 시간</dt><dd>평일 10:00 - 18:00 <span>(점심 12:00 - 13:00)</span></dd></div>
                  <div><dt>전화</dt><dd><a href={`tel:${PHONE}`}>{PHONE}</a></dd></div>
                  <div><dt>팩스</dt><dd>{FAX}</dd></div>
                  <div><dt>이메일</dt><dd><a href={`mailto:${EMAIL}`}>{EMAIL}</a></dd></div>
                </dl>
                <div className="h-maplinks">
                  <a href={maps.naver} target="_blank" rel="noreferrer">네이버 지도</a>
                  <a href={maps.kakao} target="_blank" rel="noreferrer">카카오맵</a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <HomeFooter />
      <StickyCta />
      <RememberPage />
      <RiseOnView />
    </div>
  );
}

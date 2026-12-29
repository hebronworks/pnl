import CountUp from "../CountUp";

/** 스타일 2, 3, 4는 첫 화면 문구만 다르다. */
export const heroes = {
  "2": (
    <>
      <h1>원금 최대 <em><CountUp to={90} />%</em> 탕감,</h1>
      <p className="t-hero-sub">합법적으로 빚을 없앨 수 있습니다.</p>
      <p className="t-hero-lead">합리적이고 전문적인 회생파산 도움,<br />접수되는 즉시 추심 전화가 멈춥니다.</p>
    </>
  ),
  "3": (
    <>
      <h1 className="t-long">저도 큰 빚을 가져본 적 있습니다.<br />그 마음을 알기에,<br />도산전문변호사가 되었습니다.</h1>
      <p className="t-hero-lead">전국 단 2%, 도산전문변호사.<br />당신의 채무 해결을 돕겠습니다.</p>
    </>
  ),
  "4": (
    <>
      <h1 className="t-long">전국에 단 <em>2%</em>, 도산전문변호사. <small>(2026.04 기준)</small>당신의 채무 탕감을 책임집니다.</h1>
      <p className="t-hero-lead">저도 큰 빚을 져본 적이 있습니다.<br />그래서, 당신의 채무를 꼭 해결해드리고 싶습니다.</p>
    </>
  ),
};

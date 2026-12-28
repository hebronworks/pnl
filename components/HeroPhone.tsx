/** 울리던 추심 전화가 멈추고 체크로 바뀌는 첫 화면 그림. 멈춘 모습이 기본 상태다. */
const Call = () => (
  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
);

export default function HeroPhone() {
  return (
    <svg className="hero-phone" aria-hidden="true" viewBox="0 0 342 220" fill="none">
      <rect className="hp-bg" width="342" height="220" rx="24" />
      <g className="hp-phone">
        <rect className="hp-body" x="111" y="28" width="120" height="220" rx="24" />
        <rect x="118" y="35" width="106" height="220" rx="18" fill="#fff" />
        <rect className="hp-line" x="155" y="44" width="32" height="6" rx="3" />
        <g className="hp-ringing">
          <circle className="hp-red" cx="171" cy="118" r="32" />
          <g transform="translate(157 104) scale(1.17)" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><Call /></g>
        </g>
        <g className="hp-done">
          <circle className="hp-accent" cx="171" cy="118" r="32" />
          <path className="hp-check" d="M157 119l10 10 19-21" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <rect className="hp-line" x="139" y="168" width="64" height="8" rx="4" />
        <rect className="hp-line" x="149" y="184" width="44" height="8" rx="4" />
      </g>
      {[[52, 74], [288, 60], [276, 150]].map(([x, y], i) => (
        <g key={i} className="hp-bubble" style={{ animationDelay: `${0.15 * i}s` }}>
          <circle cx={x} cy={y} r="24" fill="#fff" />
          <g className="hp-red-line" transform={`translate(${x - 10} ${y - 10}) scale(.83)`} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><Call /></g>
        </g>
      ))}
    </svg>
  );
}

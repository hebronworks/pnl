/** 솔루션 카드 오른쪽 아래 그림. 뒤에서 앞으로 갈수록 강조 컬러가 진해진다. */
const paper = "M0 8a8 8 0 0 1 8-8h40l18 18v58a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z";

/** 01 서류 검토 */
const Review = () => (
  <>
    <path className="tone-1" d={paper} transform="translate(18 34) rotate(-8 33 42)" />
    <path className="tone-2" d={paper} transform="translate(42 26)" />
    <path className="tone-4" d={paper} transform="translate(68 20)" />
    <path className="on-tone" d="M80 52h30M80 64h42M80 76h24" />
    <circle className="tone-white" cx="124" cy="92" r="22" />
    <circle className="tone-4" cx="124" cy="92" r="18" />
    <path className="on-tone" d="M116 92l6 6 11-12" />
  </>
);

/** 02 여러 규모 가운데 맞는 하나 */
const Tailored = () => (
  <>
    <rect className="tone-1" x="8" y="80" width="30" height="30" rx="8" />
    <rect className="tone-1" x="44" y="62" width="30" height="48" rx="8" />
    <rect className="tone-2" x="44" y="30" width="30" height="26" rx="8" />
    <rect className="tone-2" x="80" y="80" width="30" height="30" rx="8" />
    <rect className="tone-4" x="80" y="20" width="66" height="54" rx="12" />
    <path className="on-tone" d="M102 47l8 8 15-17" />
    <rect className="tone-3" x="116" y="80" width="30" height="30" rx="8" />
  </>
);

/** 03 진행 중인 절차에 빠르게 대응 */
const Fast = () => (
  <>
    <rect className="tone-1" x="4" y="40" width="50" height="10" rx="5" />
    <rect className="tone-2" x="22" y="60" width="42" height="10" rx="5" />
    <rect className="tone-1" x="10" y="80" width="54" height="10" rx="5" />
    <path className="tone-4" d="M108 14l38 13v29c0 25-16 43-38 53-22-10-38-28-38-53V27z" />
    <path className="tone-white" d="M112 34L91 66h15l-3 24 22-33h-15z" />
  </>
);

const arts = [Review, Tailored, Fast];

export default function SolutionArt({ index }: { index: number }) {
  const Art = arts[index];
  return <svg className="solution-art" aria-hidden="true" viewBox="0 0 150 116" fill="none"><Art /></svg>;
}

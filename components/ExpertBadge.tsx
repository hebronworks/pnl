/** 이름 옆 전문분야 배지. '전문' 표시는 대한변협 전문분야 등록을 마친 경우에만 쓸 수 있다. */
export default function ExpertBadge() {
  return (
    <em className="expert">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 1.5l2.6 2 3.300-.2 1 3.100 2.800 1.700-.9 3.200.9 3.200-2.800 1.700-1 3.100-3.300-.2-2.600 2-2.600-2-3.300.2-1-3.100-2.800-1.700.9-3.200-.9-3.200 2.800-1.700 1-3.100 3.300.2z" fill="currentColor" /><path d="M8 11.500l2.800 2.800L16 9" stroke="#f3dca0" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" /></svg>
      대한변협 인증 도산 전문
    </em>
  );
}

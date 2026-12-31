// 문의 완료 화면에서 뒤로 왔을 때 보던 자리를 바로 보여 준다. 이 탭에 스크롤 위치(숫자)만 잠깐 적어 둔다.
const KEY = "submit-scroll";

/** 완료 화면으로 넘어가기 직전에 부른다 */
export function saveScroll() {
  try {
    sessionStorage.setItem(KEY, String(Math.round(scrollY)));
    history.scrollRestoration = "manual"; // 브라우저가 맨 위에서부터 천천히 내려가는 대신 아래에서 직접 맞춘다
  } catch {}
}

export function clearScroll() {
  try {
    sessionStorage.removeItem(KEY);
    history.scrollRestoration = "auto";
  } catch {}
}

/** 뒤로 와서 페이지가 새로 열렸으면 적어 둔 자리로 바로 옮긴다 */
export function restoreScroll() {
  let y: string | null = null;
  try { y = sessionStorage.getItem(KEY); } catch {}
  clearScroll();
  const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (y === null || nav?.type !== "back_forward") return;
  // 스타일이 바뀌며 페이지 길이가 달라지므로, 자리가 맞을 때까지 몇 프레임 다시 맞춘다
  const top = Number(y);
  let left = 20;
  const step = () => {
    scrollTo({ top, behavior: "instant" });
    if (Math.abs(scrollY - top) > 2 && left-- > 0) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

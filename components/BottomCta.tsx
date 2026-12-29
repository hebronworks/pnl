"use client";

import { usePassed } from "./usePassed";

/** 하단에 떠 있는 문의 카드를 두 스타일에 보일지. 폼을 작성할 때 가려서 지금은 숨겨 둔다. */
const SHOW = false;

/**
 * 떠 있는 문의 카드. after 요소(첫 화면 버튼)가 화면 위로 사라진 뒤에 나타나고, 다시 보이면 내려간다.
 * 누르면 가까운 쪽 문의 폼으로 간다. 글자를 입력하는 동안만 키보드 자리를 비켜 준다.
 */
export default function BottomCta({ after }: { after: string }) {
  const shown = usePassed(after, true);
  if (!SHOW) return null;
  return (
    <aside className="bottom-cta" aria-label="문의 안내" data-shown={shown} inert={!shown}>
      <strong>빚 고민, 혼자 버티지 마세요</strong>
      <p>성함과 연락처만 남기시면 빠르게 연락드리겠습니다.</p>
      <a className="button press" href="#form" onClick={(e) => {
        const distance = (el: Element) => Math.abs(el.getBoundingClientRect().top);
        const [nearest] = [...document.querySelectorAll("[data-form]")].sort((a, b) => distance(a) - distance(b));
        if (!nearest) return;
        e.preventDefault();
        nearest.scrollIntoView();
      }}>문의 남기기</a>
    </aside>
  );
}

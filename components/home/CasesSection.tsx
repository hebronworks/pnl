import Link from "next/link";
import type { Case } from "@/lib/cases";
import CaseGrid from "./CaseGrid";

/** 홈의 성공사례. 관리자 미리보기에서도 같은 것을 쓴다 */
export default function CasesSection({ items, image }: { items: Case[]; image?: (name: string) => string }) {
  if (!items.length) return null;
  return (
    <section className="h-section h-black" id="cases">
      <div className="h-wrap">
        <p className="h-eyebrow" data-rise>피앤엘이 함께한 성공사례</p>
        <div className="h-head">
          <h2>수많은 사례를<br className="h-m" /> 보유하고 있습니다.</h2>
          <Link href="/cases">전체 보기 →</Link>
        </div>
        <CaseGrid items={items} image={image} />
      </div>
    </section>
  );
}

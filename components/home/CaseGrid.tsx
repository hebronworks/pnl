import Link from "next/link";
import type { Case } from "@/lib/cases";
import CaseThumb from "./CaseThumb";

export default function CaseGrid({ items, image }: { items: Case[]; image?: (name: string) => string }) {
  return (
    <ul className="h-grid">
      {items.map((c) => {
        const card = <><CaseThumb item={c} image={image} /><h3>{c.title}</h3></>;
        return (
          <li key={c.id} data-rise>
            {/* 글이 아직 없으면 빈 페이지로 보내지 않고 카드만 보여 준다 */}
            {c.body.length
              ? <Link href={`/case/${c.id}`} className="h-case">{card}<span className="h-more">자세히 보기 <i aria-hidden="true">→</i></span></Link>
              : <div className="h-case">{card}</div>}
          </li>
        );
      })}
    </ul>
  );
}

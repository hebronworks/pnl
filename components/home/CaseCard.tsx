import Link from "next/link";
import type { Case } from "@/lib/cases";
import CaseThumb from "./CaseThumb";

/** 누르면 상세 페이지로 가는 사례 카드 */
export default function CaseCard({ item: c, image, hidden }: { item: Case; image?: (name: string) => string; hidden?: boolean }) {
  return (
    <Link href={`/case/${c.id}`} className="h-case" tabIndex={hidden ? -1 : undefined} draggable={false}>
      <CaseThumb item={c} image={image} />
      <h3>{c.title}</h3>
      <span className="h-more">자세히 보기 <i aria-hidden="true">→</i></span>
    </Link>
  );
}

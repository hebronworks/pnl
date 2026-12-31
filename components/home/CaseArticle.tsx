import Image from "next/image";
import Link from "next/link";
import type { Case } from "@/lib/cases";
import { lawyers } from "@/lib/firm";
import CaseBody from "./CaseBody";
import CaseThumb from "./CaseThumb";

/** 사례 상세 글. 관리자 미리보기에서도 같은 것을 쓴다 */
export default function CaseArticle({ item: c, image }: { item: Case; image?: (name: string) => string }) {
  const charge = lawyers.filter((l) => c.lawyers.includes(l.key));
  return (
    <article className="h-article">
      <nav className="h-crumb" aria-label="현재 위치"><Link href="/">홈</Link> › <Link href="/cases">성공사례</Link></nav>
      <header>
        <span className="h-kind">{c.type}</span>
        <h1>{c.title}</h1>
        {c.date && <time dateTime={c.date}>{c.date.replaceAll("-", ".")}</time>}
      </header>
      {c.body.length ? <CaseBody body={c.body} title={c.title} image={image} /> : (
        <>
          <CaseThumb item={c} image={image} />
          <p className="h-empty">자세한 내용을 준비하고 있습니다.</p>
        </>
      )}
      {charge.length > 0 && (
        <section className="h-charge" aria-label="담당 변호사">
          {charge.map((l) => (
            <div key={l.key} className={`h-face-${l.key}`}>
              <span><Image src={l.photo} alt="" /></span>
              <p>담당 변호사<strong>{l.name} <small>{l.role}</small></strong></p>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CaseBody from "@/components/home/CaseBody";
import CaseGrid from "@/components/home/CaseGrid";
import CaseThumb from "@/components/home/CaseThumb";
import HomeFooter from "@/components/home/HomeFooter";
import HomeHeader from "@/components/home/HomeHeader";
import RememberPage from "@/components/home/RememberPage";
import StickyCta from "@/components/home/StickyCta";
import InquiryForm from "@/components/InquiryForm";
import { type Case, caseImage, cases } from "@/lib/cases";

type Props = { params: Promise<{ id: string }> };

export const dynamicParams = false;
// 사례가 하나도 없어도 빌드가 멈추지 않도록 빈 자리를 하나 둔다
export const generateStaticParams = () => (cases.length ? cases.map((c) => ({ id: String(c.id) })) : [{ id: "0" }]);

const find = async ({ params }: Props): Promise<Case | undefined> => {
  const { id } = await params;
  return cases.find((c) => String(c.id) === id);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
  const c = await find(props);
  if (!c) return {};
  const title = `${c.title} | 법무법인 피앤엘`;
  const description = c.body.find((b) => b.t === "p" && b.v.trim())?.v.replace(/\s+/g, " ").slice(0, 120) ?? `${c.type} ${c.result} - 법무법인 피앤엘 회생파산센터`;
  return {
    title, description,
    openGraph: { title, description, ...(c.thumb && { images: [caseImage(c.thumb)] }) },
    // 본문을 채우기 전의 빈 페이지는 검색에 올리지 않는다
    ...(!c.body.length && { robots: { index: false, follow: true } }),
  };
}

export default async function Page(props: Props) {
  const c = await find(props);
  if (!c) notFound();
  const others = cases.filter((x) => x.id !== c.id).slice(0, 4);
  return (
    <div className="site modern">
      <HomeHeader />
      <main>
        <article className="h-article">
          <nav className="h-crumb" aria-label="현재 위치"><Link href="/">홈</Link> › <Link href="/cases">성공사례</Link></nav>
          <h1>{c.title}</h1>
          <p className="h-meta">{c.type}{c.date && <> · <time dateTime={c.date}>{c.date.replaceAll("-", ".")}</time></>}</p>
          <CaseThumb item={c} />
          {c.body.length ? <CaseBody body={c.body} /> : <p className="h-empty">자세한 내용을 준비하고 있습니다.<br />비슷한 상황이시라면 아래에 문의를 남겨 주세요.</p>}
          <div className="h-article-end">
            <Link className="press" href="/">홈으로 돌아가기</Link>
            <a className="press" href="#form">문의 남기기</a>
          </div>
        </article>
        <section className="h-section h-grey" id="form" data-form>
          <div className="h-wrap"><InquiryForm id="case" subtitle="비슷한 상황이신가요?" /></div>
        </section>
        {others.length > 0 && (
          <section className="h-section">
            <div className="h-wrap">
              <div className="h-head"><h2>다른 성공사례</h2><Link href="/cases">전체 보기 →</Link></div>
              <CaseGrid items={others} />
            </div>
          </section>
        )}
      </main>
      <HomeFooter />
      <StickyCta />
      <RememberPage />
    </div>
  );
}

import type { Metadata } from "next";
import Landing from "@/components/Landing";
import { STYLES, type Style } from "@/lib/style";

export const dynamicParams = false;
export const generateStaticParams = () => STYLES.map((s) => ({ page: `hsps${s}` }));

// 같은 내용의 시안이 여러 주소에 있으므로, 쓸 스타일을 정해 검색을 열 때까지 검색에 걸리지 않게 둔다
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function Page({ params }: { params: Promise<{ page: string }> }) {
  return <Landing style={(await params).page.replace("hsps", "") as Style} />;
}

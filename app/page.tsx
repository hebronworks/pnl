import type { Metadata } from "next";
import HomePage from "@/components/home/HomePage";

export const metadata: Metadata = { alternates: { canonical: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/` } };

/** 메인 홈페이지(PC·모바일 반응형). 광고용 랜딩은 /hsps1 ~ /hsps4 */
export default function Page() {
  return <HomePage />;
}

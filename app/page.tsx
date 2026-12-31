import type { Metadata } from "next";
import HomePage from "@/components/home/HomePage";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const title = "법무법인 피앤엘 회생파산센터";
const description = "합리적이고 전문적인 회생파산 도움, 법무법인 피앤엘 회생파산센터";
const images = [{ url: `${base}/og-home.jpg`, width: 1200, height: 630 }];

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: `${base}/` },
  openGraph: { type: "website", locale: "ko_KR", siteName: "법무법인 피앤엘", title, description, images },
  twitter: { card: "summary_large_image", title, description, images },
};

/** 메인 홈페이지(PC·모바일 반응형). 광고용 랜딩은 /hsps1 ~ /hsps4 */
export default function Page() {
  return <HomePage />;
}

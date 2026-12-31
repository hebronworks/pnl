import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import "./modern.css";
import "./home.css";

// 배포할 때 GitHub Pages 주소(도메인을 연결하면 그 도메인)가 자동으로 들어온다
const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://hebronworks.github.io/pnl").origin.replace("http:", "https:");
const title = "회생·파산 변호사 이해원 | 법무법인 피앤엘";
const description = "합리적이고 전문적인 회생파산 도움, 법무법인 피앤엘";

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title,
  description,
  openGraph: { type: "website", locale: "ko_KR", siteName: "법무법인 피앤엘", title, description },
  twitter: { card: "summary_large_image", title, description },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}

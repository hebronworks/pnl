import type { Metadata } from "next";
import CaseList from "@/components/home/CaseList";
import HomeFooter from "@/components/home/HomeFooter";
import HomeHeader from "@/components/home/HomeHeader";
import InquiryForm from "@/components/InquiryForm";
import RememberPage from "@/components/home/RememberPage";
import RiseOnView from "@/components/RiseOnView";
import StickyCta from "@/components/home/StickyCta";
import { cases } from "@/lib/cases";

const title = "회생·파산 성공사례 | 법무법인 피앤엘 회생파산센터";
const description = "법무법인 피앤엘 회생파산센터의 개인회생·파산 성공사례";
const images = [`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/og-home.jpg`];

export const metadata: Metadata = { title, description, openGraph: { title, description, images }, twitter: { card: "summary_large_image", title, description, images } };

export default function Page() {
  return (
    <div className="site modern">
      <HomeHeader />
      <main>
        <section className="h-section h-first">
          <div className="h-wrap">
            <h1 className="h-title">성공사례</h1>
            {cases.length ? <CaseList items={cases} /> : <p className="h-empty">사례를 준비하고 있습니다.</p>}
          </div>
        </section>
        <section className="h-section h-grey" id="form" data-form>
          <div className="h-wrap"><InquiryForm id="cases" subtitle="비슷한 상황이신가요?" /></div>
        </section>
      </main>
      <HomeFooter />
      <StickyCta />
      <RememberPage />
      <RiseOnView />
    </div>
  );
}

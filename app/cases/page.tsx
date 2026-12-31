import type { Metadata } from "next";
import CaseGrid from "@/components/home/CaseGrid";
import HomeFooter from "@/components/home/HomeFooter";
import HomeHeader from "@/components/home/HomeHeader";
import InquiryForm from "@/components/InquiryForm";
import RememberPage from "@/components/home/RememberPage";
import RiseOnView from "@/components/RiseOnView";
import StickyCta from "@/components/home/StickyCta";
import { cases } from "@/lib/cases";

export const metadata: Metadata = { title: "회생·파산 성공사례 | 법무법인 피앤엘", description: "법무법인 피앤엘 회생파산센터의 개인회생·파산 성공사례" };

export default function Page() {
  return (
    <div className="site modern">
      <HomeHeader />
      <main>
        <section className="h-section h-first">
          <div className="h-wrap">
            <h1 className="h-title">성공사례</h1>
            {cases.length ? <CaseGrid items={cases} /> : <p className="h-empty">사례를 준비하고 있습니다.</p>}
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

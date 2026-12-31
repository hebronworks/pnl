import type { Metadata } from "next";
import SubmitDone from "@/components/SubmitDone";

export const metadata: Metadata = { title: "문의 완료 | 법무법인 피앤엘", robots: { index: false, follow: false } };

/** 문의 완료 화면. 문의 제출(전환)을 이 주소의 조회로 셀 수 있다. 이름·연락처는 주소에 담지 않는다. */
export default function Page() {
  return <SubmitDone />;
}

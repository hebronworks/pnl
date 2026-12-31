import type { Metadata } from "next";
import Admin from "@/components/admin/Admin";
import "../admin.css";

export const metadata: Metadata = { title: "성공사례 관리 | 법무법인 피앤엘", robots: { index: false, follow: false } };

export default function Page() {
  return <Admin />;
}

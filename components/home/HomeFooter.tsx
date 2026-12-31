import Link from "next/link";
import { PHONE } from "@/lib/content";
import { ADDRESS, ADDRESS_DETAIL, EMAIL } from "@/lib/firm";

export default function HomeFooter() {
  return (
    <footer className="h-footer">
      <div className="h-wrap">
        <strong>법무법인 피앤엘</strong>
        <p>대표변호사 이해원 | 광고책임변호사 이재윤 | <span>사업자등록번호 651-86-03279</span></p>
        <p>{ADDRESS} {ADDRESS_DETAIL}</p>
        <p>전국 대표번호 <a href={`tel:${PHONE}`}>{PHONE}</a> | <a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
        <p className="h-legal"><Link href="/privacy">개인정보 처리방침 | 면책약관</Link></p>
        <p>© 2024. P&amp;L LAW. All rights reserved.</p>
      </div>
    </footer>
  );
}

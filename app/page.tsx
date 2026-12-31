import type { Metadata } from "next";
import Landing from "@/components/Landing";
import { HOME_STYLE } from "@/lib/style";

export const metadata: Metadata = { robots: { index: false, follow: true } };

/** 홈은 나중에 따로 만든다. 그때까지는 스타일 1을 보여 준다 */
export default function Page() {
  return <Landing style={HOME_STYLE} />;
}

import OriginalPage from "@/components/OriginalPage";
import StyleSwitch from "@/components/StyleSwitch";
import TossPage from "@/components/toss/TossPage";

export default function Page() {
  return <StyleSwitch original={<OriginalPage />} toss={<TossPage />} />;
}

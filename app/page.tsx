import OriginalPage from "@/components/OriginalPage";
import StyleSwitch from "@/components/StyleSwitch";
import ModernPage from "@/components/modern/ModernPage";

export default function Page() {
  return <StyleSwitch original={<OriginalPage />} modern={<ModernPage />} />;
}

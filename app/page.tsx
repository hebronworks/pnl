import OriginalPage from "@/components/OriginalPage";
import StyleSwitch from "@/components/StyleSwitch";
import ModernPage from "@/components/modern/ModernPage";

export default function Page() {
  return <StyleSwitch pages={{ "1": <OriginalPage />, "2": <ModernPage copy="2" />, "3": <ModernPage copy="3" />, "4": <ModernPage copy="4" /> }} />;
}

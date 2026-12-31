import OriginalPage from "./OriginalPage";
import StyleSwitch from "./StyleSwitch";
import ModernPage from "./modern/ModernPage";
import type { Style } from "@/lib/style";

/** 주소에 맞는 스타일 한 장 */
export default function Landing({ style }: { style: Style }) {
  return (
    <>
      {style === "1" ? <OriginalPage /> : <ModernPage copy={style} />}
      <StyleSwitch style={style} />
    </>
  );
}

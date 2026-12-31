import { type Case, caseImage } from "@/lib/cases";

/** 올린 사진이 있으면 사진, 없으면 상황과 도장으로 만든 카드 */
export default function CaseThumb({ item, image = caseImage }: { item: Pick<Case, "type" | "result" | "thumb">; image?: (name: string) => string }) {
  if (item.thumb) {
    return (
      <div className="h-thumb" data-photo="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image(item.thumb)} alt="" loading="lazy" />
        {item.result && <strong>{item.result}</strong>}
      </div>
    );
  }
  return (
    <div className="h-thumb" aria-hidden="true">
      <span>{item.type}</span>
      {item.result && <strong>{item.result}</strong>}
    </div>
  );
}

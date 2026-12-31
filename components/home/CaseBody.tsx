import { type Block, caseImage } from "@/lib/cases";

export default function CaseBody({ body }: { body: Block[] }) {
  return (
    <div className="h-body">
      {body.map((b, i) => {
        if (!b.v.trim()) return null;
        if (b.t === "h") return <h2 key={i}>{b.v}</h2>;
        // eslint-disable-next-line @next/next/no-img-element
        if (b.t === "img") return <img key={i} src={caseImage(b.v)} alt="" loading="lazy" />;
        return <p key={i}>{b.v}</p>;
      })}
    </div>
  );
}

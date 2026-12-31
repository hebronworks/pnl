import { Fragment, type ReactNode } from "react";
import { caseImage, type Node } from "@/lib/cases";

type Props = { body: Node[]; title: string; image?: (name: string) => string };

export default function CaseBody({ body, title, image = caseImage }: Props) {
  const align = (n: Node) => (n.attrs?.textAlign === "center" ? { textAlign: "center" as const } : undefined);
  const draw = (nodes: Node[] = []): ReactNode => nodes.map((n, i) => {
    switch (n.type) {
      case "heading": return n.attrs?.level === 3 ? <h3 key={i} style={align(n)}>{draw(n.content)}</h3> : <h2 key={i} style={align(n)}>{draw(n.content)}</h2>;
      case "paragraph": return <p key={i} style={align(n)}>{n.content?.length ? draw(n.content) : <br />}</p>;
      case "blockquote": return <blockquote key={i}>{draw(n.content)}</blockquote>;
      case "horizontalRule": return <hr key={i} />;
      case "bulletList": return <ul key={i}>{draw(n.content)}</ul>;
      case "orderedList": return <ol key={i} start={n.attrs?.start}>{draw(n.content)}</ol>;
      case "listItem": return <li key={i}>{draw(n.content)}</li>;
      case "hardBreak": return <br key={i} />;
      // eslint-disable-next-line @next/next/no-img-element
      case "image": return n.attrs?.src ? <img key={i} src={image(n.attrs.src)} alt={`${title} 관련 사진`} loading="lazy" /> : null;
      case "text": {
        const has = (type: string) => n.marks?.some((m) => m.type === type);
        let out: ReactNode = n.text;
        if (has("bold")) out = <strong>{out}</strong>;
        if (has("underline")) out = <u>{out}</u>;
        if (has("accent")) out = <mark>{out}</mark>;
        return <Fragment key={i}>{out}</Fragment>;
      }
      default: return null;
    }
  });
  return <div className="h-body">{draw(body)}</div>;
}

import { Fragment, type ReactNode } from "react";
import { caseImage, type Node } from "@/lib/cases";

type Props = { body: Node[]; title: string; image?: (name: string) => string };

export default function CaseBody({ body, title, image = caseImage }: Props) {
  const draw = (nodes: Node[] = []): ReactNode => nodes.map((n, i) => {
    switch (n.type) {
      case "heading": return <h2 key={i}>{draw(n.content)}</h2>;
      case "paragraph": return <p key={i}>{draw(n.content)}</p>;
      case "bulletList": return <ul key={i}>{draw(n.content)}</ul>;
      case "orderedList": return <ol key={i} start={n.attrs?.start}>{draw(n.content)}</ol>;
      case "listItem": return <li key={i}>{draw(n.content)}</li>;
      case "hardBreak": return <br key={i} />;
      // eslint-disable-next-line @next/next/no-img-element
      case "image": return n.attrs?.src ? <img key={i} src={image(n.attrs.src)} alt={`${title} 관련 사진`} loading="lazy" /> : null;
      case "text": return n.marks?.some((m) => m.type === "bold") ? <strong key={i}>{n.text}</strong> : <Fragment key={i}>{n.text}</Fragment>;
      default: return null;
    }
  });
  return <div className="h-body">{draw(body)}</div>;
}

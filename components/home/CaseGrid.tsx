import type { Case } from "@/lib/cases";
import CaseCard from "./CaseCard";

export default function CaseGrid({ items, image }: { items: Case[]; image?: (name: string) => string }) {
  return <ul className="h-grid">{items.map((c) => <li key={c.id} data-rise><CaseCard item={c} image={image} /></li>)}</ul>;
}

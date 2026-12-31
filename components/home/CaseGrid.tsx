import Link from "next/link";
import type { Case } from "@/lib/cases";
import CaseThumb from "./CaseThumb";

export default function CaseGrid({ items }: { items: Case[] }) {
  return (
    <ul className="h-grid">
      {items.map((c) => (
        <li key={c.id} data-rise>
          <Link href={`/case/${c.id}`} className="h-case">
            <CaseThumb item={c} />
            <h3>{c.title}</h3>
            <span className="h-more">자세히 보기 <i aria-hidden="true">→</i></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

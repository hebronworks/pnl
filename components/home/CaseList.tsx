"use client";

import { useState } from "react";
import type { Case } from "@/lib/cases";
import CaseGrid from "./CaseGrid";

/** 성공사례 전체 목록. 카테고리를 누르면 그 사례만 남는다 */
export default function CaseList({ items }: { items: Case[] }) {
  const [kind, setKind] = useState("");
  const kinds = [...new Set(items.map((c) => c.type))];
  return (
    <>
      {kinds.length > 1 && (
        <div className="h-kinds" role="group" aria-label="카테고리">
          {["", ...kinds].map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{k || "전체"}</button>)}
        </div>
      )}
      <CaseGrid items={kind ? items.filter((c) => c.type === kind) : items} />
    </>
  );
}

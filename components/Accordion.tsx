"use client";

import { useEffect, useId, useState } from "react";
import type { QA } from "@/lib/content";
import { Chevron } from "./icons";

// 다른 페이지에 다녀와도 열어 둔 항목과 화면 높이가 그대로 남는다
const lastOpen = new Map<string, number>();

/** 하나를 열면 나머지는 접힌다. */
export default function Accordion({ name, items }: { name: string; items: QA[] }) {
  const [open, setOpen] = useState(() => lastOpen.get(name) ?? 0);
  useEffect(() => { lastOpen.set(name, open); }, [name, open]);
  const id = useId();
  return (
    <div className="accordion" data-rise>
      {items.map((item, i) => (
        <div key={item.q} data-open={open === i}>
          <h3>
            <button type="button" className="row" aria-expanded={open === i} aria-controls={`${id}-${i}`} onClick={() => setOpen(open === i ? -1 : i)}>
              {item.q}
              <Chevron />
            </button>
          </h3>
          <div className="fold" id={`${id}-${i}`}><div><p>{item.a}</p></div></div>
        </div>
      ))}
    </div>
  );
}

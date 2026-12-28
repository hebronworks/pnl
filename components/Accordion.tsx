"use client";

import { useId, useState } from "react";
import type { QA } from "@/lib/content";
import { Chevron } from "./icons";

/** 하나를 열면 나머지는 접힌다. */
export default function Accordion({ items }: { items: QA[] }) {
  const [open, setOpen] = useState(0);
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

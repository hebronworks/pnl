"use client";

import { useEffect, useState } from "react";

export default function CountUp({ to }: { to: number }) {
  const [value, setValue] = useState(to);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      const k = Math.min(1, Math.max(0, (now - start) / 1000));
      setValue(Math.round(to * (1 - (1 - k) ** 4)));
      if (k < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [to]);
  // 숫자를 한 번만 넣어야 검색엔진과 화면 낭독기가 겹쳐 읽지 않는다
  return <span>{value}</span>;
}

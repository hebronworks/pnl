"use client";

import { useEffect, useRef } from "react";
import basic from "@/assets/hero-poster.jpg";

/** 소리 없이 반복 재생되는 배경 영상. 동작 줄이기 설정에서는 첫 장면만 보인다. */
export default function HeroVideo({ src = "/hero.mp4", poster = basic.src }: { src?: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (calm.matches) return video.pause();
      // iOS는 muted가 확실히 켜져 있어야 자동 재생한다. 저전력 모드 등으로 막히면 첫 장면이 남는다.
      video.muted = true;
      video.play().catch(() => {});
    };
    sync();
    calm.addEventListener("change", sync);
    return () => calm.removeEventListener("change", sync);
  }, []);
  return (
    <video ref={ref} className="hero-video" src={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${src}`} poster={poster} muted loop playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
  );
}

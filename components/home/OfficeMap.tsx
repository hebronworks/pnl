"use client";

import { useEffect, useRef, useState } from "react";
import { maps, OFFICE } from "@/lib/firm";

/** 네이버 클라우드 Maps의 Client ID. 화면에 드러나는 값이고, 콘솔에 등록한 주소에서만 작동한다 */
const KEY = process.env.NEXT_PUBLIC_NAVER_MAP_KEY || "iv7lfs0vkb";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type NaverWindow = Window & { naver?: any; navermap_authFailure?: () => void };

let loading: Promise<void> | undefined;
const load = () => (loading ??= new Promise((ok, fail) => {
  const s = document.createElement("script");
  s.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${KEY}`;
  s.async = true;
  s.onload = () => ok();
  s.onerror = () => { loading = undefined; fail(); };
  document.head.append(s);
}));

/** 네이버 지도. 주소가 등록되지 않았거나 불러오지 못하면 구글 지도를 대신 보여 준다 */
export default function OfficeMap() {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const w = window as NaverWindow;
    let gone = false;
    // 지도 근처까지 내려왔을 때만 불러온다
    const watch = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return;
      watch.disconnect();
      w.navermap_authFailure = () => { if (!gone) setFailed(true); };
      try {
        await load();
        if (gone) return;
        const at = new w.naver.maps.LatLng(OFFICE.lat, OFFICE.lng);
        const map = new w.naver.maps.Map(el, {
          center: at, zoom: 17, zoomControl: true, zoomControlOptions: { position: w.naver.maps.Position.TOP_RIGHT },
          // 페이지를 내리다가 지도에 걸리지 않게 한다
          scrollWheel: false, draggable: matchMedia("(pointer: fine)").matches,
        });
        new w.naver.maps.Marker({ position: at, map, title: "법무법인 피앤엘" });
      } catch {
        if (!gone) setFailed(true);
      }
    }, { rootMargin: "400px" });
    watch.observe(el);
    return () => { gone = true; watch.disconnect(); };
  }, []);

  return (
    <div className="h-map">
      {failed
        ? <iframe src={maps.embed} title="법무법인 피앤엘 위치 지도" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        : <div className="h-naver" ref={box} role="region" aria-label="법무법인 피앤엘 위치 지도" />}
    </div>
  );
}

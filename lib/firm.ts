import type { StaticImageData } from "next/image";
import kang from "@/assets/kang-taejun.webp";
import lee from "@/assets/lee-haewon.webp";
import { career } from "./content";

export const FAX = "02-521-5786";
export const EMAIL = "pnl@lawfirmpnl.co.kr";
export const ADDRESS = "서울 서초구 반포대로26길 15";
export const ADDRESS_DETAIL = "3층(리우빌딩)";

/** 지도 핀 위치 */
export const OFFICE = { lat: 37.490412, lng: 127.010047 };

type Lawyer = { key: string; name: string; role: string; photo: StaticImageData; career: string[]; expert?: boolean };

export const lawyers: Lawyer[] = [
  { key: "lee", name: "이해원", role: "대표 변호사", photo: lee, career, expert: true },
  {
    key: "kang", name: "강태준", role: "대표 변호사", photo: kang,
    career: ["고려대학교 법과대학 법학과 졸업", "전) 법무법인(유한) 주원", "전) 법무법인 선린", "전) 법률사무소 황금률 · 법률사무소 유"],
  },
];

const q = encodeURIComponent(ADDRESS);
export const maps = {
  embed: `https://www.google.com/maps?q=${q}&hl=ko&z=17&output=embed`,
  naver: `https://map.naver.com/p/search/${q}`,
  kakao: `https://map.kakao.com/?q=${q}`,
};

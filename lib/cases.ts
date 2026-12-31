import data from "@/content/cases.json";
import { BASE } from "./style";

/** h: 소제목, p: 문단, img: 사진(파일 이름) */
export type Block = { t: "h" | "p" | "img"; v: string };
export type Case = {
  id: number;
  /** 카드에 크게 보이는 상황. 예: 도박 채무 */
  type: string;
  /** 도장 문구. 예: 탕감률 90% */
  result: string;
  title: string;
  /** 2026-12-31 형식. 비워 두면 화면에 안 보인다 */
  date: string;
  /** 비워 두면 상황과 도장으로 썸네일을 만든다 */
  thumb: string;
  body: Block[];
  hidden: boolean;
};

/** 관리자 화면이 저장하는 원본. 위에 있을수록 먼저 보인다 */
export const allCases = data as Case[];
export const cases = allCases.filter((c) => !c.hidden);

export const caseImage = (name: string) => (/^(data|blob):/.test(name) ? name : `${BASE}/cases/${name}`);

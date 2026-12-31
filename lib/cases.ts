import data from "@/content/cases.json";
import { BASE } from "./style";

/** 본문 한 조각. 관리자 편집기(Tiptap)의 문서 형식을 그대로 쓴다 */
export type Node = {
  type: "heading" | "paragraph" | "bulletList" | "orderedList" | "listItem" | "blockquote" | "horizontalRule" | "image" | "hardBreak" | "text";
  attrs?: { src?: string; start?: number; level?: number; textAlign?: string | null };
  content?: Node[];
  text?: string;
  marks?: { type: string }[];
};
/** home: 홈과 목록, list: 성공사례 목록에만, none: 숨김 */
export type Show = "home" | "list" | "none";
export type Case = {
  id: number;
  /** 카테고리. 카드에 크게 보인다. 예: 도박 채무 */
  type: string;
  /** 도장 문구. 예: 탕감률 90% */
  result: string;
  title: string;
  /** 2026-12-31 형식. 비워 두면 화면에 안 보인다 */
  date: string;
  /** 비워 두면 상황과 도장으로 썸네일을 만든다 */
  thumb: string;
  body: Node[];
  /** 담당 변호사. lib/firm.ts 의 key */
  lawyers: string[];
  show: Show;
};

/** 홈에 보일 사례 카드 수. 나머지는 /cases 에서 본다 */
export const HOME_COUNT = 8;

/** 관리자 화면이 저장하는 원본. 위에 있을수록 먼저 보인다 */
export const allCases = data as Case[];
export const cases = allCases.filter((c) => c.show !== "none");
export const homeCases = cases.filter((c) => c.show === "home").slice(0, HOME_COUNT);

export const caseImage = (name: string) => (name.startsWith("data:") ? name : `${BASE}/cases/${name}`);

export const plainText = (nodes: Node[] = []): string => nodes.map((n) => n.text ?? (n.type === "hardBreak" ? " " : plainText(n.content))).join(" ").replace(/\s+/g, " ").trim();

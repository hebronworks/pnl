/** 스타일 번호 = 주소 번호. /hsps1 ~ /hsps4 */
export const STYLES = ["1", "2", "3", "4"] as const;
export type Style = (typeof STYLES)[number];

/** 화면 옆 스타일 비교 버튼을 보일지. 다시 비교할 때만 true로 바꾼다 */
export const SHOW_COMPARE = false;

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

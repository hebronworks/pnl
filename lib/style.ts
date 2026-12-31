/** 스타일 번호 = 주소 번호. /hsps1 ~ /hsps4 */
export const STYLES = ["1", "2", "3", "4"] as const;
export type Style = (typeof STYLES)[number];

/** 홈(/)이 따로 만들어지기 전까지 홈 주소에 보여 줄 스타일 */
export const HOME_STYLE: Style = "1";

/** 화면 옆 스타일 비교 버튼을 보일지. 다시 비교할 때만 true로 바꾼다 */
export const SHOW_COMPARE = false;

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

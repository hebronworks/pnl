// Cloudflare Turnstile (Invisible) — 고객 화면에 아무것도 보이지 않는 봇 확인.
// 폼에 처음 입력할 때 불러오고, 통과증(토큰)을 받아 문의와 함께 보낸다. 진짜인지는 앱스 스크립트가 확인한다.
// 비밀 키는 앱스 스크립트의 스크립트 속성에만 있다. 여기 있는 사이트 키는 공개용이다.
const SITE_KEY = "0x4AAAAAAHJCo4hwlgvmisEm";
const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
/** 제출할 때 통과증을 기다리는 최대 시간. 넘으면 통과증 없이 사유와 함께 보낸다 */
const WAIT_MS = 8000;

type Turnstile = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  reset: (id: string) => void;
};
const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

let started = false;
let widget: string | undefined;
let token = "";
/** 통과증을 못 받은 이유. 시트에 남겨 원인을 찾을 때 쓴다 (개인정보 없음) */
let problem = "";
let waiting: ((token: string) => void)[] = [];

function settle(value: string) {
  token = value;
  waiting.forEach((done) => done(value));
  waiting = [];
}

/** 폼에 처음 손댈 때 부른다. 여러 번 불러도 한 번만 시작한다 */
export function prepareTurnstile() {
  if (started) return;
  started = true;
  const script = document.createElement("script");
  script.src = SCRIPT;
  script.async = true;
  script.onload = () => {
    const box = document.body.appendChild(document.createElement("div"));
    widget = api()?.render(box, {
      sitekey: SITE_KEY,
      callback: (value: string) => { problem = ""; settle(value); },
      "retry-interval": 1500,
      "expired-callback": () => { token = ""; },
      "error-callback": (code: unknown) => { token = ""; problem = `오류 ${code}`; return true; }, // 자동으로 다시 시도한다
    });
  };
  // 광고 차단 등으로 못 불러오면 다음 제출 때 다시 시도한다
  script.onerror = () => { script.remove(); started = false; problem = "불러오기 실패"; settle(""); };
  document.head.appendChild(script);
}

/** 통과증을 꺼낸다. 한 번만 쓸 수 있어서 꺼내면 비운다. 못 받으면 빈 값 */
export async function takeToken(): Promise<string> {
  prepareTurnstile();
  const value = token || await new Promise<string>((resolve) => {
    waiting.push(resolve);
    setTimeout(() => resolve(""), WAIT_MS);
  });
  token = "";
  return value;
}

/** 통과증을 못 받았을 때의 이유 */
export const tokenProblem = () => problem || "시간 초과";

/** 제출이 끝났거나 실패했을 때 다음 제출용 통과증을 새로 받는다 */
export function renewToken() {
  if (widget) api()?.reset(widget);
}

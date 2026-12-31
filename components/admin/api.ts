import { type Case, caseImage } from "@/lib/cases";

/** 사례 관리용 앱스 스크립트 주소. 비밀 값이 아니며, 로그인해야 쓸 수 있다 */
export const ENDPOINT =
  process.env.NEXT_PUBLIC_ADMIN_ENDPOINT || "https://script.google.com/macros/s/AKfycbxNfQ7qg4jd1QiklzZr__B-IaOLS-riqxehiF3hOCx7C6ckZ3tuToMia0D5GwPt-NwH/exec";

/** 방금 올린 사진도 배포를 기다리지 않고 보이도록 저장소에서 바로 읽는다 */
export const adminImage = (name: string) => (ENDPOINT && !name.startsWith("data:") ? `https://raw.githubusercontent.com/hebronworks/pnl/${process.env.NEXT_PUBLIC_ADMIN_BRANCH ?? "main"}/public/cases/${name}` : caseImage(name));

export type NewImage = { key: string; data: string };
export type Account = { id: string; master: boolean; temp: boolean };
type Reply = { ok: boolean; change?: boolean; master?: boolean; accounts?: Account[]; password?: string; code?: string; message?: string; token?: string; cases?: Case[]; id?: number | string };

export class AuthError extends Error {}
/** 임시 비밀번호를 아직 바꾸지 않은 상태 */
export class ChangeError extends Error {}

export async function call(body: object): Promise<Reply> {
  let reply: Reply;
  try {
    // text/plain 이어야 Apps Script가 사전 확인 요청 없이 받는다
    const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) });
    reply = await res.json();
  } catch {
    throw new Error("연결하지 못했습니다. 인터넷 상태를 확인하고, 저장 중이었다면 목록을 새로 열어 반영됐는지 먼저 확인해 주세요.");
  }
  if (reply.ok) return reply;
  if (reply.code === "auth") throw new AuthError(reply.message);
  if (reply.code === "change") throw new ChangeError(reply.message);
  throw new Error(reply.message || "처리하지 못했습니다.");
}

/** 저장되는 사진 한 장의 최대 크기. 서버(Code.gs의 MAX_IMAGE)도 같은 값으로 막는다 */
const MAX_BYTES = 1024 * 1024;
/** 고를 수 있는 원본의 최대 크기 */
const MAX_FILE_MB = 30;
/** 사례 하나에 넣을 수 있는 본문 사진 수 */
export const MAX_PHOTOS = 20;

/** 화면에서 가장 크게 보일 때(고해상도 화면 2배)에 맞춘 권장 크기 */
export const PHOTO = { side: 1600, text: "가로 1600px (가로형은 1600×1067)" };
export const THUMB = { side: 1050, text: "1050×900px (7:6 비율)" };

const bytes = (url: string) => (url.length - url.indexOf(",") - 1) * 0.75;

/** 사진을 가로 side px 안으로 줄여 1MB가 넘지 않는 JPG로 바꾼다 */
export async function shrink(file: File, side: number): Promise<string> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new Error(`${file.name}: ${MAX_FILE_MB}MB가 넘는 사진은 올릴 수 없습니다.`);
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error(`${file.name}: 열 수 없는 사진입니다. JPG나 PNG로 올려 주세요.`); }
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d")!;
  let k = Math.min(1, side / bitmap.width, 8000 / bitmap.height);
  // 화질을 조금씩 낮춰 보고, 그래도 크면 크기를 줄인다
  for (;;) {
    canvas.width = Math.max(1, Math.round(bitmap.width * k));
    canvas.height = Math.max(1, Math.round(bitmap.height * k));
    g.fillStyle = "#fff"; // 투명한 PNG가 검게 나오지 않게
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.84, 0.76, 0.68]) {
      const url = canvas.toDataURL("image/jpeg", quality);
      if (bytes(url) <= MAX_BYTES) return url;
    }
    k *= 0.85;
  }
}

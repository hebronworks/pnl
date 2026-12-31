import { type Case, caseImage } from "@/lib/cases";

export const ENDPOINT = process.env.NEXT_PUBLIC_ADMIN_ENDPOINT ?? "";

/** 방금 올린 사진도 배포를 기다리지 않고 보이도록 저장소에서 바로 읽는다 */
export const adminImage = (name: string) => (ENDPOINT && !name.startsWith("data:") ? `https://raw.githubusercontent.com/hebronworks/pnl/main/public/cases/${name}` : caseImage(name));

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

/** 큰 사진을 가로세로 1600px 안으로 줄여 JPG로 바꾼다 */
export async function shrink(file: File): Promise<string> {
  let bitmap: ImageBitmap;
  try { bitmap = await createImageBitmap(file); } catch { throw new Error("이 사진은 열 수 없습니다. JPG나 PNG로 올려 주세요."); }
  const k = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * k);
  canvas.height = Math.round(bitmap.height * k);
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff"; // 투명한 PNG가 검게 나오지 않게
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.84);
}

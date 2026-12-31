// 이번 방문에서 랜딩을 거쳐 왔는지. 거쳐 왔으면 "이전"이 보던 위치로 돌아간다.
let visited = false;
export const markVisited = () => { visited = true; };
export const wasVisited = () => visited;

// 마지막으로 본 랜딩 주소의 스타일. 완료 화면의 색과 돌아갈 주소에만 쓴다.
const KEY = "last-page";
export function rememberPage(path: string) { try { sessionStorage.setItem(KEY, path); } catch {} }
export function lastPage() { try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; } }

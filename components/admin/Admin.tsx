"use client";

import { useEffect, useState } from "react";
import { allCases, type Case, HOME_COUNT } from "@/lib/cases";
import CaseThumb from "../home/CaseThumb";
import Accounts from "./Accounts";
import { adminImage, AuthError, call, ChangeError, ENDPOINT, type NewImage } from "./api";
import Editor from "./Editor";

const KEY = "pnl-admin";
const DEMO = !ENDPOINT;
const readToken = () => { try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; } };
const keepToken = (t: string) => { try { if (t) sessionStorage.setItem(KEY, t); else sessionStorage.removeItem(KEY); } catch {} };

/** 성공사례 관리. 연결 주소가 없으면 저장되지 않는 연습 화면으로 열린다. */
export default function Admin() {
  const [token, setToken] = useState("");
  const [list, setList] = useState<Case[] | null>(null);
  const [editing, setEditing] = useState<Case | "new" | null>(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  /** first: 임시 비밀번호로 처음 들어와 꼭 바꿔야 하는 상태 */
  const [changing, setChanging] = useState<false | "mine" | "first">(false);
  const [master, setMaster] = useState(false);
  const [managing, setManaging] = useState(false);

  async function run<T>(label: string, work: () => Promise<T>): Promise<T | undefined> {
    setBusy(label);
    setNotice(null);
    try {
      return await work();
    } catch (e) {
      if (e instanceof AuthError) { keepToken(""); setToken(""); setList(null); setEditing(null); setManaging(false); setChanging(false); }
      if (e instanceof ChangeError) { setToken(readToken()); setChanging("first"); return; }
      setNotice({ text: (e as Error).message, bad: true });
    } finally {
      setBusy("");
    }
  }

  useEffect(() => {
    const saved = readToken();
    if (DEMO || !saved) return;
    run("불러오는 중", async () => {
      const r = await call({ action: "list", token: saved });
      setToken(saved);
      setMaster(Boolean(r.master));
      setList(r.cases!);
    });
  }, []);

  const done = DEMO ? "연습 화면이라 실제로 저장되지는 않습니다." : "저장했습니다. 1~3분 뒤 홈페이지에 보입니다.";

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const first = await run("확인 중", async () => {
      const r = DEMO ? { token: "demo", change: true, master: true, cases: allCases } : await call({ action: "login", user, password });
      if (!DEMO) keepToken(r.token!);
      setToken(r.token!);
      if (r.change) { setChanging("first"); return true; }
      setMaster(Boolean(r.master));
      setList(r.cases!);
    });
    // 처음 로그인이면 방금 넣은 임시 비밀번호를 다시 묻지 않는다
    if (!first) setPassword("");
  }

  function logout() {
    if (editing && !confirm("저장하지 않은 내용이 사라집니다. 로그아웃할까요?")) return;
    if (!DEMO) call({ action: "logout", token }).catch(() => {});
    keepToken("");
    setToken("");
    setList(null);
    setEditing(null);
    setManaging(false);
    setMaster(false);
    setNotice(null);
    closePassword();
  }

  function closePassword() {
    setChanging(false);
    setPassword("");
    setNext("");
    setAgain("");
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (next.length < 10) return setNotice({ text: "새 비밀번호는 10자 이상으로 정해 주세요.", bad: true });
    if (next !== again) return setNotice({ text: "새 비밀번호 두 칸이 서로 다릅니다.", bad: true });
    const ok = await run("바꾸는 중", async () => {
      const r = DEMO ? { token: "demo", master: true, cases: list ?? allCases } : await call({ action: "password", token, password, next });
      if (!DEMO) keepToken(r.token!);
      setToken(r.token!);
      setMaster(Boolean(r.master));
      setList(r.cases!);
      return true;
    });
    if (!ok) return;
    const first = changing === "first";
    closePassword();
    setNotice({ text: DEMO ? done : first ? "비밀번호를 바꿨습니다. 다음부터는 새 비밀번호로 로그인하세요." : "비밀번호를 바꿨습니다. 다른 기기의 로그인은 모두 풀렸습니다." });
  }

  async function save(item: Case, images: NewImage[]) {
    const ok = await run("저장 중", async () => {
      if (DEMO) {
        const urls = new Map(images.map((i) => [i.key, `data:image/jpeg;base64,${i.data}`]));
        const fix = (v: string) => urls.get(v) ?? v;
        const next = { ...item, id: item.id || Math.max(0, ...list!.map((c) => c.id)) + 1, thumb: fix(item.thumb), body: item.body.map((n) => (n.type === "image" ? { ...n, attrs: { src: fix(n.attrs!.src!) } } : n)) };
        setList(item.id ? list!.map((c) => (c.id === item.id ? next : c)) : [next, ...list!]);
      } else {
        setList((await call({ action: "save", token, item, images })).cases!);
      }
      return true;
    });
    if (!ok) return;
    setEditing(null);
    setNotice({ text: done });
    scrollTo({ top: 0, behavior: "instant" });
  }

  async function remove(item: Case) {
    const ok = await run("삭제 중", async () => {
      setList(DEMO ? list!.filter((c) => c.id !== item.id) : (await call({ action: "remove", token, id: item.id })).cases!);
      return true;
    });
    if (!ok) return;
    setEditing(null);
    setNotice({ text: DEMO ? done : "삭제했습니다. 1~3분 뒤 홈페이지에서 사라집니다." });
  }

  async function move(i: number, by: number) {
    const next = [...list!];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    await run("순서 바꾸는 중", async () => {
      setList(DEMO ? next : (await call({ action: "order", token, ids: next.map((c) => c.id) })).cases!);
      setNotice({ text: done });
    });
  }

  const onHome = new Set((list ?? []).filter((c) => c.show === "home").slice(0, HOME_COUNT).map((c) => c.id));
  const showLabel = (c: Case) => (c.show === "none" ? "숨김" : onHome.has(c.id) ? "홈에 보임" : "목록에만 보임");

  return (
    <div className="site modern a-page" data-wide={Boolean(editing)}>
      <header className="a-top"><strong>성공사례 관리</strong>{token && <div>{!editing && !changing && !managing && <>{master && <button type="button" onClick={() => { setManaging(true); setNotice(null); }}>계정 관리</button>}<button type="button" onClick={() => { setChanging("mine"); setNotice(null); }}>비밀번호 변경</button></>}<button type="button" onClick={logout}>로그아웃</button></div>}</header>
      <main className="a-main">
        {DEMO && <p className="a-note">연결 전 연습 화면입니다. 아이디와 비밀번호는 아무거나 넣으시면 되고, 무엇을 해도 홈페이지는 바뀌지 않습니다.</p>}
        {notice && <p className="a-note" data-bad={notice.bad} role="status">{notice.text}</p>}
        {busy && <p className="a-busy" role="status">{busy}…</p>}

        {!token ? (
          <form className="a-login" onSubmit={login}>
            <h1>관리자 로그인</h1>
            <label>아이디<input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={user} onChange={(e) => setUser(e.target.value)} /></label>
            <label>비밀번호<input name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <button type="submit" className="a-primary" disabled={!user.trim() || !password || Boolean(busy)}>로그인</button>
          </form>
        ) : changing ? (
          <form className="a-login" onSubmit={changePassword}>
            <h1>{changing === "first" ? "새 비밀번호 정하기" : "비밀번호 변경"}</h1>
            {changing === "first" && <p className="a-lead">처음 로그인하셨습니다. 앞으로 쓰실 비밀번호로 바꿔 주세요.</p>}
            <input className="a-hide" name="username" autoComplete="username" value={user} readOnly tabIndex={-1} aria-hidden="true" />
            <label hidden={changing === "first" && Boolean(user)}>{changing === "first" ? "임시 비밀번호" : "지금 비밀번호"}<input name="old" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <label>새 비밀번호 (10자 이상)<input name="new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></label>
            <label>새 비밀번호 한 번 더<input name="again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} /></label>
            <button type="submit" className="a-primary" disabled={!password || !next || !again || Boolean(busy)}>바꾸기</button>
            {changing === "mine" && <button type="button" className="a-cancel" onClick={() => { closePassword(); setNotice(null); }}>취소</button>}
          </form>
        ) : managing ? (
          <Accounts token={token} demo={DEMO} busy={Boolean(busy)} run={run} onClose={() => { setManaging(false); setNotice(null); }} />
        ) : editing ? (
          <Editor item={editing === "new" ? null : editing} list={list ?? []} busy={Boolean(busy)} onSave={save} onRemove={remove} onClose={() => { setEditing(null); setNotice(null); }} />
        ) : list && (
          <>
            <button type="button" className="a-primary" onClick={() => { setEditing("new"); setNotice(null); scrollTo(0, 0); }}>+ 새 사례 올리기</button>
            <p className="a-help">위에 있는 사례가 먼저 보이고, 홈 화면에는 위에서부터 {HOME_COUNT}개까지 나옵니다.</p>
            <ul className="a-list">
              {list.map((c, i) => (
                <li key={c.id}>
                  <CaseThumb item={c} image={adminImage} />
                  <button type="button" className="a-open" onClick={() => { setEditing(c); setNotice(null); scrollTo(0, 0); }}>
                    <strong>{c.title}</strong>
                    <span>{showLabel(c)}{!c.body.length && " · 본문 없음"}{c.date && ` · ${c.date}`}</span>
                  </button>
                  <div>
                    <button type="button" aria-label={`${c.title} 위로`} disabled={!i || Boolean(busy)} onClick={() => move(i, -1)}>↑</button>
                    <button type="button" aria-label={`${c.title} 아래로`} disabled={i === list.length - 1 || Boolean(busy)} onClick={() => move(i, 1)}>↓</button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}

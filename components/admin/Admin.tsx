"use client";

import { useEffect, useState } from "react";
import { allCases, type Case } from "@/lib/cases";
import CaseThumb from "../home/CaseThumb";
import { AuthError, call, ENDPOINT, type NewImage } from "./api";
import Editor from "./Editor";

const KEY = "pnl-admin";
const DEMO = !ENDPOINT;
const readToken = () => { try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; } };
const keepToken = (t: string) => { try { if (t) sessionStorage.setItem(KEY, t); else sessionStorage.removeItem(KEY); } catch {} };

/** 성공사례 관리. 연결 주소가 없으면 저장되지 않는 연습 화면으로 열린다. */
export default function Admin() {
  const [token, setToken] = useState("");
  const [list, setList] = useState<Case[] | null>(DEMO ? allCases : null);
  const [editing, setEditing] = useState<Case | "new" | null>(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<{ text: string; bad?: boolean } | null>(null);
  const [password, setPassword] = useState("");

  async function run<T>(label: string, work: () => Promise<T>): Promise<T | undefined> {
    setBusy(label);
    setNotice(null);
    try {
      return await work();
    } catch (e) {
      if (e instanceof AuthError) { keepToken(""); setToken(""); }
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
      setList(r.cases!);
    });
  }, []);

  const done = DEMO ? "연습 화면이라 실제로 저장되지는 않습니다." : "저장했습니다. 1~3분 뒤 홈페이지에 보입니다.";

  async function login(e: React.FormEvent) {
    e.preventDefault();
    await run("확인 중", async () => {
      const r = await call({ action: "login", password });
      keepToken(r.token!);
      setToken(r.token!);
      setList(r.cases!);
      setPassword("");
    });
  }

  async function save(item: Case, images: NewImage[]) {
    const ok = await run("저장 중", async () => {
      if (DEMO) {
        const urls = new Map(images.map((i) => [i.key, `data:image/jpeg;base64,${i.data}`]));
        const fix = (v: string) => urls.get(v) ?? v;
        const next = { ...item, id: item.id || Math.max(0, ...list!.map((c) => c.id)) + 1, thumb: fix(item.thumb), body: item.body.map((b) => (b.t === "img" ? { ...b, v: fix(b.v) } : b)) };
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

  return (
    <div className="site modern a-page">
      <header className="a-top"><strong>성공사례 관리</strong>{token && <button type="button" onClick={() => { keepToken(""); setToken(""); setList(null); setEditing(null); }}>로그아웃</button>}</header>
      <main className="a-main">
        {DEMO && <p className="a-note">아직 연결 전인 연습 화면입니다. 눌러 보셔도 홈페이지는 바뀌지 않습니다.</p>}
        {notice && <p className="a-note" data-bad={notice.bad} role="status">{notice.text}</p>}
        {busy && <p className="a-busy" role="status">{busy}…</p>}

        {!DEMO && !token ? (
          <form className="a-login" onSubmit={login}>
            <h1>관리자 로그인</h1>
            <label>비밀번호<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
            <button type="submit" className="a-primary" disabled={!password || Boolean(busy)}>로그인</button>
          </form>
        ) : editing ? (
          <Editor item={editing === "new" ? null : editing} busy={Boolean(busy)} onSave={save} onRemove={remove} onClose={() => { setEditing(null); setNotice(null); }} />
        ) : list && (
          <>
            <button type="button" className="a-primary" onClick={() => { setEditing("new"); setNotice(null); scrollTo(0, 0); }}>+ 새 사례 올리기</button>
            <p className="a-help">위에 있는 사례가 홈페이지에서 먼저 보입니다.</p>
            <ul className="a-list">
              {list.map((c, i) => (
                <li key={c.id}>
                  <CaseThumb item={c} />
                  <button type="button" className="a-open" onClick={() => { setEditing(c); setNotice(null); scrollTo(0, 0); }}>
                    <strong>{c.title}</strong>
                    <span>{c.hidden ? "숨김" : "공개 중"}{!c.body.length && " · 본문 없음"}{c.date && ` · ${c.date}`}</span>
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

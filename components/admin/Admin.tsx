"use client";

import { useCallback, useEffect, useState } from "react";
import { allCases, type Case, HOME_COUNT } from "@/lib/cases";
import { BASE } from "@/lib/style";
import CaseThumb from "../home/CaseThumb";
import Accounts from "./Accounts";
import { adminImage, AuthError, call, ChangeError, ENDPOINT, type NewImage } from "./api";
import Editor from "./Editor";
import { Badge, Icon, type Note, Sheet, Toast, useAsk } from "./ui";

const KEY = "pnl-admin";
const DEMO = !ENDPOINT;
const readToken = () => { try { return sessionStorage.getItem(KEY) ?? ""; } catch { return ""; } };
const keepToken = (t: string) => { try { if (t) sessionStorage.setItem(KEY, t); else sessionStorage.removeItem(KEY); } catch {} };

type Screen = "list" | "edit" | "order" | "people" | "password";
const FILTERS = [["all", "전체"], ["home", "대표 사례"], ["list", "목록에만"], ["none", "숨김"], ["empty", "글 없음"]] as const;
type Filter = (typeof FILTERS)[number][0];

/** 성공사례 관리. 연결 주소가 없으면 저장되지 않는 연습 화면으로 열린다. */
export default function Admin() {
  const [token, setToken] = useState("");
  const [ready, setReady] = useState(DEMO);
  const [list, setList] = useState<Case[] | null>(null);
  const [screen, setScreen] = useState<Screen>("list");
  const [editing, setEditing] = useState<Case | null>(null);
  const [order, setOrder] = useState<Case[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState<Note>(null);
  const [master, setMaster] = useState(false);
  /** 임시 비밀번호로 들어와 꼭 바꿔야 하는 상태 */
  const [first, setFirst] = useState(false);
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [ask, dialog] = useAsk();

  const say = useCallback((text: string, bad = false) => setNote(text ? { text, bad, key: Date.now() } : null), []);
  const go = useCallback((to: Screen) => { setScreen(to); scrollTo(0, 0); }, []);
  const leave = () => { keepToken(""); setToken(""); setList(null); setMaster(false); setFirst(false); setScreen("list"); clearPassword(); };
  function clearPassword() { setPassword(""); setNext(""); setAgain(""); }

  async function run<T>(label: string, work: () => Promise<T>): Promise<T | undefined> {
    setBusy(label);
    setNote(null);
    try {
      return await work();
    } catch (e) {
      if (e instanceof ChangeError) { setToken(readToken()); setFirst(true); return; }
      if (e instanceof AuthError) leave();
      say((e as Error).message, true);
    } finally {
      setBusy("");
    }
  }

  useEffect(() => {
    if (DEMO) return;
    const saved = readToken();
    if (!saved) return setReady(true);
    run("불러오는 중", async () => {
      const r = await call({ action: "list", token: saved });
      setToken(saved);
      setMaster(Boolean(r.master));
      setList(r.cases!);
    }).finally(() => setReady(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saved = (text: string) => say(DEMO ? "연습 화면이라 실제로 저장되지는 않아요" : text);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const change = await run("확인 중", async () => {
      const r = DEMO ? { token: "demo", change: true, master: true, cases: allCases } : await call({ action: "login", user, password });
      if (!DEMO) keepToken(r.token!);
      setToken(r.token!);
      if (r.change) { setFirst(true); return true; }
      setMaster(Boolean(r.master));
      setList(r.cases!);
    });
    // 처음 로그인이면 방금 넣은 임시 비밀번호를 다시 묻지 않는다
    if (!change) setPassword("");
  }

  async function logout() {
    setMenu(false);
    if (!DEMO) call({ action: "logout", token }).catch(() => {});
    leave();
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run("바꾸는 중", async () => {
      const r = DEMO ? { token: "demo", master: true, cases: list ?? allCases } : await call({ action: "password", token, password, next });
      if (!DEMO) keepToken(r.token!);
      setToken(r.token!);
      setMaster(Boolean(r.master));
      setList(r.cases!);
      return true;
    });
    if (!ok) return;
    clearPassword();
    setFirst(false);
    go("list");
    saved(first ? "비밀번호를 바꿨어요. 다음부터 새 비밀번호로 로그인하세요" : "비밀번호를 바꿨어요. 다른 기기에서는 로그아웃돼요");
  }

  async function save(item: Case, images: NewImage[]) {
    const ok = await run("저장 중", async () => {
      if (DEMO) {
        const urls = new Map(images.map((i) => [i.key, `data:image/jpeg;base64,${i.data}`]));
        const fix = (v: string) => urls.get(v) ?? v;
        const made = { ...item, id: item.id || Math.max(0, ...list!.map((c) => c.id)) + 1, thumb: fix(item.thumb), body: item.body.map((n) => (n.type === "image" ? { ...n, attrs: { src: fix(n.attrs!.src!) } } : n)) };
        setList(item.id ? list!.map((c) => (c.id === item.id ? made : c)) : [made, ...list!]);
      } else {
        setList((await call({ action: "save", token, item, images })).cases!);
      }
      return true;
    });
    if (!ok) return;
    setFilter("all");
    go("list");
    saved("저장했어요. 1~3분 뒤 홈페이지에 보여요");
  }

  async function remove(item: Case) {
    if (!(await ask({ title: "이 사례를 삭제할까요?", text: `"${item.title}" 글과 사진이 모두 지워지고 되돌릴 수 없어요.`, ok: "삭제하기", danger: true }))) return;
    const ok = await run("삭제 중", async () => {
      setList(DEMO ? list!.filter((c) => c.id !== item.id) : (await call({ action: "remove", token, id: item.id })).cases!);
      return true;
    });
    if (!ok) return;
    go("list");
    saved("삭제했어요. 1~3분 뒤 홈페이지에서 사라져요");
  }

  async function saveOrder() {
    const ok = await run("저장 중", async () => {
      setList(DEMO ? order : (await call({ action: "order", token, ids: order.map((c) => c.id) })).cases!);
      return true;
    });
    if (!ok) return;
    go("list");
    saved("순서를 바꿨어요. 1~3분 뒤 홈페이지에 보여요");
  }

  const moved = order.some((c, i) => c !== list?.[i]);
  const swap = (i: number, by: number) => setOrder((o) => { const n = [...o]; [n[i], n[i + by]] = [n[i + by], n[i]]; return n; });
  const onHome = new Set((list ?? []).filter((c) => c.show === "home").slice(0, HOME_COUNT).map((c) => c.id));
  const fits = (c: Case, f: Filter) => f === "all" || (f === "empty" ? !c.body.length : f === "home" ? onHome.has(c.id) : f === "list" ? c.show !== "none" && !onHome.has(c.id) : c.show === "none");
  const count = (f: Filter) => (list ?? []).filter((c) => fits(c, f)).length;
  const rows = (list ?? []).filter((c) => fits(c, filter));
  const open = (c: Case | null) => { setEditing(c); setNote(null); go("edit"); };
  const inside = Boolean(token) && !first && list;

  return (
    <div className="ad">
      {!inside ? ready && (
        <main className="ad-main ad-narrow">
          {!token ? (
            <form className="ad-login" onSubmit={login}>
              <p className="ad-brand">법무법인 피앤엘</p>
              <h1>성공사례 관리자<br />로그인해 주세요</h1>
              {DEMO && <p className="ad-tip">연결 전 연습 화면이에요. 아이디와 비밀번호는 아무거나 넣어 보세요. 홈페이지는 바뀌지 않아요.</p>}
              <label className="ad-field">아이디<input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} value={user} onChange={(e) => setUser(e.target.value)} /></label>
              <label className="ad-field">비밀번호<input name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
              <button type="submit" className="ad-button" disabled={!user.trim() || !password || Boolean(busy)}>{busy || "로그인"}</button>
            </form>
          ) : passwordForm()}
        </main>
      ) : screen === "edit" ? (
        <Editor key={editing?.id ?? "new"} item={editing} list={list} busy={Boolean(busy)} say={say} ask={ask} onSave={save} onRemove={remove} onClose={() => go("list")} />
      ) : screen === "people" ? (
        <Accounts token={token} demo={DEMO} busy={Boolean(busy)} run={run} ask={ask} onClose={() => go("list")} />
      ) : screen === "password" ? (
        <><header className="ad-top"><button type="button" aria-label="뒤로" onClick={() => { clearPassword(); go("list"); }}><Icon name="back" /></button></header><main className="ad-main ad-narrow">{passwordForm()}</main></>
      ) : screen === "order" ? (
        <>
          <header className="ad-top"><button type="button" aria-label="뒤로" onClick={async () => { if (!moved || (await ask({ title: "바꾼 순서를 저장하지 않고 나갈까요?", ok: "나가기" }))) go("list"); }}><Icon name="back" /></button></header>
          <main className="ad-main">
            <h1>순서 바꾸기</h1>
            <p className="ad-sub">위에 있을수록 먼저 보여요. 홈 첫 화면에는 대표 사례가 위에서부터 {HOME_COUNT}개까지 나와요.</p>
            <ol className="ad-list ad-order">
              {order.map((c, i) => (
                <li key={c.id}>
                  <b>{i + 1}</b>
                  <strong>{c.title}</strong>
                  <button type="button" aria-label={`${c.title} 위로`} disabled={!i} onClick={() => swap(i, -1)}><Icon name="up" /></button>
                  <button type="button" aria-label={`${c.title} 아래로`} disabled={i === order.length - 1} onClick={() => swap(i, 1)}><Icon name="down" /></button>
                </li>
              ))}
            </ol>
          </main>
          <div className="ad-cta"><button type="button" className="ad-button" disabled={!moved || Boolean(busy)} onClick={saveOrder}>{busy || "저장하기"}</button></div>
        </>
      ) : (
        <>
          <header className="ad-top"><span>법무법인 피앤엘</span><button type="button" aria-label="메뉴" onClick={() => setMenu(true)}><Icon name="more" /></button></header>
          <main className="ad-main">
            <div className="ad-title"><h1>성공사례 <em>{list.length}</em></h1>{list.length > 1 && <button type="button" className="ad-small" onClick={() => { setOrder(list); go("order"); }}>순서 바꾸기</button>}</div>
            {DEMO && <p className="ad-tip">연결 전 연습 화면이에요. 마음껏 눌러 보세요. 홈페이지는 바뀌지 않아요.</p>}
            <div className="ad-chips" role="group" aria-label="골라 보기">
              {FILTERS.map(([key, label]) => (key === "all" || count(key) > 0) && <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} {count(key)}</button>)}
            </div>
            <ul className="ad-list">
              {rows.map((c) => (
                <li key={c.id}>
                  <button type="button" className="ad-row" onClick={() => open(c)}>
                    <CaseThumb item={c} image={adminImage} />
                    <span className="ad-row-text">
                      <strong>{c.title}</strong>
                      <span className="ad-badges">
                        {c.show === "none" ? <Badge>숨김</Badge> : onHome.has(c.id) ? <Badge tone="blue">대표 사례</Badge> : <Badge>목록에만</Badge>}
                        {!c.body.length && <Badge tone="orange">글을 써 주세요</Badge>}
                      </span>
                    </span>
                    <Icon name="next" size={20} />
                  </button>
                </li>
              ))}
            </ul>
            {!rows.length && <p className="ad-none">{list.length ? "여기에 해당하는 사례가 없어요" : "아직 올린 사례가 없어요"}</p>}
          </main>
          <div className="ad-cta"><button type="button" className="ad-button" onClick={() => open(null)}><Icon name="plus" />새 사례 올리기</button></div>
        </>
      )}

      {menu && (
        <Sheet title="메뉴" onClose={() => setMenu(false)}>
          <a href={`${BASE}/`} target="_blank" rel="noreferrer">홈페이지 보기</a>
          {master && <button type="button" onClick={() => { setMenu(false); go("people"); }}>계정 관리</button>}
          <button type="button" onClick={() => { setMenu(false); go("password"); }}>비밀번호 변경</button>
          <button type="button" onClick={logout}>로그아웃</button>
        </Sheet>
      )}
      {dialog}
      <Toast note={note} onDone={() => setNote(null)} />
    </div>
  );

  function passwordForm() {
    const short = next.length > 0 && next.length < 10;
    const differ = again.length > 0 && again !== next;
    return (
      <form className="ad-login" onSubmit={changePassword}>
        <h1>{first ? <>앞으로 쓸 비밀번호를<br />정해 주세요</> : "비밀번호 변경"}</h1>
        <input className="ad-hide" name="username" autoComplete="username" value={user} readOnly tabIndex={-1} aria-hidden="true" />
        <label className="ad-field" hidden={first && Boolean(user)}>{first ? "임시 비밀번호" : "지금 비밀번호"}<input name="old" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        <label className="ad-field" data-bad={short}>새 비밀번호<input name="new" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /><small>10자 이상으로 정해 주세요</small></label>
        <label className="ad-field" data-bad={differ}>새 비밀번호 확인<input name="again" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />{differ && <small>위에 적은 비밀번호와 달라요</small>}</label>
        <button type="submit" className="ad-button" disabled={!password || next.length < 10 || next !== again || Boolean(busy)}>{busy || "바꾸기"}</button>
      </form>
    );
  }
}

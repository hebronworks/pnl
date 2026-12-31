"use client";

import { useEffect, useState } from "react";
import { type Account, call } from "./api";
import { Badge, Icon, type useAsk } from "./ui";

const SAMPLE: Account[] = [{ id: "pnlmaster", master: true, temp: false }, { id: "pnl", master: false, temp: true }];

/** 만들 수 있는 부계정 수. 서버(Code.gs)도 같은 값으로 막는다 */
const MAX_SUBS = 2;

type Props = { token: string; demo: boolean; busy: boolean; ask: ReturnType<typeof useAsk>[0]; run: <T>(label: string, work: () => Promise<T>) => Promise<T | undefined>; onClose: () => void };

/** 마스터만 보는 계정 관리 */
export default function Accounts({ token, demo, busy, ask, run, onClose }: Props) {
  const [people, setPeople] = useState<Account[] | null>(demo ? SAMPLE : null);
  const [made, setMade] = useState<{ id: string; password: string } | null>(null);
  const [id, setId] = useState("");

  async function send(action: string, target = "") {
    return run("처리 중", async () => {
      if (demo) {
        const rest = people!.filter((p) => p.id !== target);
        setPeople(action === "account_remove" ? rest : [...rest, { id: target, master: false, temp: true }]);
        setMade(action === "account_remove" ? null : { id: target, password: "abcd-2345-wxyz" });
        return true;
      }
      const r = await call({ action, token, id: target });
      setPeople(r.accounts!);
      setMade(r.password ? { id: target, password: r.password } : null);
      return true;
    });
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (!demo) send("accounts"); }, []);

  return (
    <>
      <header className="ad-top"><button type="button" aria-label="뒤로" onClick={onClose}><Icon name="back" /></button></header>
      <main className="ad-main">
        <h1>계정 관리</h1>
        <p className="ad-sub ad-lead">마스터 1개와 부계정 {MAX_SUBS}개까지 쓸 수 있어요.</p>
        {made && (
          <div className="ad-card ad-temp" role="status">
            <p><b>{made.id}</b> 님의 임시 비밀번호</p>
            <code>{made.password}</code>
            <p>지금만 볼 수 있어요. 본인에게 전달해 주세요. 처음 로그인하면 새 비밀번호로 바꾸게 돼요.</p>
          </div>
        )}
        {people && (
          <>
            <ul className="ad-list ad-people">
              {people.map((p) => (
                <li key={p.id}>
                  <div><strong>{p.id}</strong><Badge tone={p.master ? "main" : "grey"}>{p.master ? "마스터" : "부계정"}</Badge>{p.temp && <Badge tone="orange">첫 로그인 전</Badge>}</div>
                  {!p.master && (
                    <div>
                      <button type="button" className="ad-small" disabled={busy} onClick={async () => { if (await ask({ title: "임시 비밀번호를 새로 만들까요?", text: `${p.id} 계정의 지금 비밀번호는 쓸 수 없게 돼요.`, ok: "만들기" })) send("account_reset", p.id); }}>임시 비밀번호 발급</button>
                      <button type="button" className="ad-small" data-kind="danger" disabled={busy} onClick={async () => { if (await ask({ title: `${p.id} 계정을 삭제할까요?`, text: "바로 로그아웃돼요. 올린 사례는 그대로 남아요.", ok: "삭제하기", danger: true })) send("account_remove", p.id); }}>삭제</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {people.filter((p) => !p.master).length < MAX_SUBS ? <form className="ad-card" onSubmit={async (e) => { e.preventDefault(); if (await send("account_add", id.trim().toLowerCase())) setId(""); }}>
              <h2>부계정 추가</h2>
              <label className="ad-field">아이디<input name="newid" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="영어 소문자와 숫자" value={id} onChange={(e) => setId(e.target.value)} /></label>
              <button type="submit" className="ad-button" data-kind="weak" disabled={busy || !id.trim()}>추가하기</button>
            </form> : <p className="ad-none ad-full">부계정 {MAX_SUBS}개를 모두 쓰고 있어요. 새로 만들려면 하나를 삭제해 주세요.</p>}
          </>
        )}
      </main>
    </>
  );
}

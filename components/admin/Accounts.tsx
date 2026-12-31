"use client";

import { useEffect, useState } from "react";
import { type Account, call } from "./api";

const SAMPLE: Account[] = [{ id: "pnlmaster", master: true, temp: false }, { id: "pnl", master: false, temp: true }];

type Props = { token: string; demo: boolean; busy: boolean; run: <T>(label: string, work: () => Promise<T>) => Promise<T | undefined>; onClose: () => void };

/** 마스터만 보는 계정 관리 */
export default function Accounts({ token, demo, busy, run, onClose }: Props) {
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
    <div>
      <button type="button" className="a-back" onClick={onClose}>← 목록으로</button>
      <h1>계정 관리</h1>
      {made && (
        <div className="a-temp" role="status">
          <strong>{made.id}</strong> 임시 비밀번호
          <code>{made.password}</code>
          이 화면을 벗어나면 다시 볼 수 없습니다. 본인에게 전달해 주세요. 처음 로그인할 때 새 비밀번호로 바꾸게 됩니다.
        </div>
      )}
      {people && (
        <>
          <ul className="a-people">
            {people.map((p) => (
              <li key={p.id}>
                <strong>{p.id}</strong><span>{p.master ? "마스터" : "부계정"}{p.temp && " · 아직 비밀번호를 바꾸지 않음"}</span>
                {!p.master && (
                  <div>
                    <button type="button" disabled={busy} onClick={() => { if (confirm(`${p.id} 계정의 임시 비밀번호를 새로 만들까요? 지금 비밀번호는 쓸 수 없게 됩니다.`)) send("account_reset", p.id); }}>임시 비밀번호 발급</button>
                    <button type="button" className="a-del" disabled={busy} onClick={() => { if (confirm(`${p.id} 계정을 삭제할까요? 바로 로그아웃됩니다. 올린 사례는 그대로 남습니다.`)) send("account_remove", p.id); }}>삭제</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <form className="a-newid" onSubmit={async (e) => { e.preventDefault(); if (await send("account_add", id.trim().toLowerCase())) setId(""); }}>
            <label>새 부계정 아이디<input autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="영어 소문자와 숫자" value={id} onChange={(e) => setId(e.target.value)} /></label>
            <button type="submit" className="a-primary" disabled={busy || !id.trim()}>추가</button>
          </form>
        </>
      )}
    </div>
  );
}

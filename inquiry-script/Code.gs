/**
 * 홈페이지 문의 접수 (pnllaw.kr, pswlaw.kr 공용)
 * 문의를 사이트별 시트에 저장하고 알림 메일을 no-reply 주소로 보낸다.
 *
 * - 회사용(Workspace) 계정으로 배포해야 한다. 개인 Gmail에서는 noReply 발송이 되지 않는다.
 * - 사이트마다 주소 끝에 ?site=pnl, ?site=cheonan 을 붙여 부른다.
 * - 시트 ID와 받는 메일은 공개 저장소에 적지 않는다. 실제 값은 앱스 스크립트에만 있다.
 * - Turnstile 비밀 키: 프로젝트 설정 > 스크립트 속성 > TURNSTILE_SECRET (두 사이트가 같은 키를 쓴다)
 * - 고친 뒤에는 배포 관리 > 수정 > 새 버전으로 올려야 주소가 바뀌지 않는다.
 */
const SITES = {
  pnl: {
    book: "시트 ID",
    emails: ["받는 메일"],
    sender: "법무법인 피앤엘 홈페이지",
    subject: "[회생·파산 문의] ",
  },
  cheonan: {
    book: "시트 ID",
    emails: ["받는 메일"],
    sender: "박상우 법률사무소 홈페이지",
    subject: "[홈페이지 문의] ",
  },
};
const SHEET_NAME = "문의내역";
const SPAM_SHEET_NAME = "스팸 의심"; // 없으면 자동으로 만들어진다

function doGet() {
  return json({ ok: true });
}

function doPost(e) {
  try {
    const id = String((e && e.parameter && e.parameter.site) || "");
    const site = Object.prototype.hasOwnProperty.call(SITES, id) ? SITES[id] : null;
    if (!site) return json({ result: "error", ok: false, error: "unknown_site" });
    let data = {};
    try { data = JSON.parse(e.postData.contents) || {}; } catch (err) { data = {}; }

    const name = clip(data.name, 50);
    const phone = normalizePhone(data.phone);
    const form = id === "pnl" ? pnlForm(data) : cheonanForm(data);
    // 봇 확인은 시간이 걸릴 수 있어 시트를 잠그기 전에 먼저 한다
    const human = checkTurnstile(data.token, clip(data.botError, 60));
    const reasons = [];
    if (human.state === "fail") reasons.push(human.reason);
    if (!/^[1-9]\d{7,9}$/.test(phone) || /(\d)\1{6,}/.test(phone)) reasons.push("전화번호 형식 이상");
    if (/https?:\/\/|www\./i.test(form.message || "")) reasons.push("내용에 인터넷 주소");

    let mail = null;
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const book = SpreadsheetApp.openById(site.book);
      const main = book.getSheetByName(SHEET_NAME);
      if (!main) throw new Error("시트 탭을 찾을 수 없음: " + SHEET_NAME);
      const now = new Date();
      // 10분 안에 같은 이름·번호로 이미 저장됐으면 다시 저장하지 않는다
      if (isDuplicate(main, name, phone, now)) return json({ result: "success", ok: true, duplicate: true });
      const sheet = reasons.length ? getSpamSheet(book, main) : main;
      if (sheet !== main && isDuplicate(sheet, name, phone, now)) return json({ result: "success", ok: true, duplicate: true });

      const time = Utilities.formatDate(now, "Asia/Seoul", "yyyy-MM-dd HH:mm:ss");
      const reference = clip(form.reference, 1000) + (human.state === "unknown" ? " | 봇 확인 못 함(" + human.reason + ")" : "");
      const row = [
        time, safe(reference), safe(name), phone,
        "[개인정보 동의여부] " + (isAgreed(data.agree) ? "on" : "확인 안 됨") + form.situation,
        false, false, "", "+82" + phone, safe(clip(data.ip, 60)),
      ];
      if (reasons.length) row.push(reasons.join(", "));
      const nextRow = findNextRow(sheet);
      sheet.getRange(nextRow, 4).setNumberFormat("@");
      sheet.getRange(nextRow, 9).setNumberFormat("@");
      sheet.getRange(nextRow, 1, 1, row.length).setValues([row]);
      SpreadsheetApp.flush();
      mail = { time: time, name: name, phone: phone, lines: form.lines, url: book.getUrl() + "#gid=" + sheet.getSheetId() };
    } finally { lock.releaseLock(); }

    // 스팸 의심 문의는 '스팸 의심' 탭에만 남기고 메일은 보내지 않는다
    // 메일 발송이 실패해도 시트에는 이미 저장됐으므로 접수는 성공으로 처리한다
    if (!reasons.length) notify(site, mail);
    return json({ result: "success", ok: true });
  } catch (err) {
    console.error(String(err)); // 이름·연락처는 기록하지 않는다
    return json({ result: "error", ok: false, error: "save_failed" });
  }
}

// ── 사이트마다 다른 부분 ──

function pnlForm(data) {
  const asset = clip(data.asset, 100), debt = clip(data.debt, 100), income = clip(data.income, 100);
  let ref = String(data.page || "알 수 없음");
  if (data.style) ref += " | hsps" + data.style;
  if (data.gclid) ref += " | gclid=" + data.gclid;
  return {
    reference: ref,
    situation: "\n[채무보다 재산이 많나요?] " + asset + "\n[채무] " + debt + "\n[소득여부] " + income,
    lines: ["채무보다 재산이 많나요?: " + (asset || "선택 안 함"), "채무: " + (debt || "선택 안 함"), "소득여부: " + (income || "선택 안 함")],
  };
}

function cheonanForm(data) {
  const message = clip(data.message, 2000);
  let ref = String(data.page || "천안 변호사");
  ["style", "photo", "gclid", "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (k) {
    if (data[k] !== undefined && data[k] !== null && String(data[k]) !== "") ref += " | " + k + "=" + data[k];
  });
  return { reference: ref, message: message, situation: "\n[상황 설명] " + message, lines: ["[남기신 말씀]", message || "(없음)"] };
}

// ── 공통 ──

/** 새 문의 알림 메일 */
function notify(site, m) {
  try {
    if (MailApp.getRemainingDailyQuota() < site.emails.length) {
      console.warn("오늘 메일 발송 한도를 다 써서 알림을 보내지 않음");
      return;
    }
    const name = m.name.replace(/\s+/g, " ") || "이름 없음";
    MailApp.sendEmail({
      to: site.emails.join(","),
      name: site.sender,
      noReply: true,
      subject: site.subject + name + "님",
      body: ["성함: " + name, "연락처: " + formatPhone(m.phone), "접수 시각: " + m.time, ""].concat(m.lines, ["", "시트에서 보기: " + m.url]).join("\n"),
    });
  } catch (err) {
    console.error("알림 메일 실패: " + String(err));
  }
}

/** Turnstile 통과증 확인. state: pass(통과) / fail(실패) / unknown(설정·통신 문제로 확인 못 함) */
function checkTurnstile(token, botError) {
  const secret = PropertiesService.getScriptProperties().getProperty("TURNSTILE_SECRET");
  if (!secret) return { state: "unknown", reason: "비밀 키 없음" };
  // 홈페이지에서 왔지만 고객 브라우저 사정으로 확인을 못 받은 경우: 진짜 고객일 수 있어 놓치지 않는다
  if (!token && botError) return { state: "unknown", reason: String(botError).replace(/\s+/g, " ") };
  if (!token) return { state: "fail", reason: "통과증 없음" };
  if (String(token).length > 2048) return { state: "fail", reason: "통과증 형식 오류" };
  try {
    const res = UrlFetchApp.fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "post",
      payload: { secret: secret.trim(), response: String(token) },
      muteHttpExceptions: true,
    });
    const result = JSON.parse(res.getContentText());
    if (result.success === true) return { state: "pass", reason: "" };
    const codes = (result["error-codes"] || []).join(",");
    // 통과증 문제일 때만 실패로 본다. 비밀 키·서버 문제로 진짜 고객이 스팸으로 가지 않게 한다
    if (/input-response|timeout-or-duplicate/.test(codes)) return { state: "fail", reason: "봇 확인 실패: " + codes };
    return { state: "unknown", reason: codes || "응답 오류" };
  } catch (err) {
    console.error("Turnstile 통신 오류: " + String(err).slice(0, 300));
    return { state: "unknown", reason: "통신 오류" };
  }
}

function isDuplicate(sheet, name, phone, now) {
  const last = sheet.getLastRow();
  if (last < 2) return false;
  return sheet.getRange(2, 1, last - 1, 4).getValues().some(function (r) {
    return r[0] && String(r[2]) === name && normalizePhone(r[3]) === phone && now.getTime() - new Date(r[0]).getTime() < 10 * 60 * 1000;
  });
}

/** A열이 비어 있는 첫 줄. 빈 줄이 없으면 한 줄 늘린다 */
function findNextRow(sheet) {
  const maxRow = sheet.getMaxRows();
  if (maxRow > 1) {
    const rows = sheet.getRange(2, 1, maxRow - 1, 1).getValues();
    for (let i = 0; i < rows.length; i++) if (rows[i][0] === "" || rows[i][0] === null) return i + 2;
  }
  sheet.insertRowAfter(maxRow);
  return maxRow + 1;
}

/** 스팸 의심 탭. 처음 쓸 때 문의내역 탭의 제목 줄을 그대로 가져와 만든다 */
function getSpamSheet(book, main) {
  let sheet = book.getSheetByName(SPAM_SHEET_NAME);
  if (sheet) return sheet;
  sheet = book.insertSheet(SPAM_SHEET_NAME, book.getNumSheets());
  const titles = main.getRange(1, 1, 1, 10).getValues()[0];
  titles.push("의심 사유");
  sheet.getRange(1, 1, 1, titles.length).setValues([titles]).setFontWeight("bold");
  sheet.setFrozenRows(1);
  return sheet;
}

function isAgreed(v) { return v === true || v === "true" || v === "on"; }
function normalizePhone(v) {
  let d = String(v || "").replace(/[^0-9]/g, "");
  if (d.length > 10 && d.indexOf("82") === 0) d = d.slice(2);
  return d.replace(/^0/, "").slice(0, 15);
}
/** 1012345678 → 010-1234-5678 */
function formatPhone(digits) {
  const d = "0" + digits;
  const head = d.indexOf("02") === 0 ? 2 : 3;
  return d.slice(0, head) + "-" + d.slice(head, -4) + "-" + d.slice(-4);
}
function clip(v, max) { return String(v === undefined || v === null ? "" : v).trim().slice(0, max); }
/** =, +, -, @ 로 시작하는 입력이 시트에서 수식으로 실행되지 않게 글자로 저장한다 */
function safe(v) { return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** 편집기에서 실행: 권한을 허용하고 시트·비밀 키를 점검한다. 시트에 문의를 쓰거나 메일을 보내지 않는다 */
function 설정확인() {
  Object.keys(SITES).forEach(function (id) {
    const main = SpreadsheetApp.openById(SITES[id].book).getSheetByName(SHEET_NAME);
    if (!main) throw new Error(id + ": 문의내역 탭이 없습니다.");
    main.getRange("D2").setNumberFormat("@"); // 편집 권한 확인 (원래도 글자 형식이라 바뀌는 것은 없다)
    console.log(id + " 시트: 정상");
  });
  const r = checkTurnstile("setup-check"); // 가짜 통과증을 거절하면 비밀 키가 맞는 것이다
  console.log("Turnstile 비밀 키: " + (r.state === "fail" ? "정상" : "확인 필요 - " + r.reason));
  console.log("오늘 남은 메일 발송 수: " + MailApp.getRemainingDailyQuota());
}

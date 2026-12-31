/**
 * 법무법인 피앤엘 성공사례 관리용 스크립트 (Google Apps Script 웹 앱)
 *
 * 홈페이지 /admin 에서 저장하면 이 스크립트가 GitHub 저장소의 content/cases.json 과
 * public/cases/ 사진을 바꾼다. 그러면 홈페이지가 자동으로 다시 만들어진다(1~3분).
 *
 * 스크립트 속성(프로젝트 설정)에 넣을 값
 *   GITHUB_TOKEN   : hebronworks/pnl 저장소만, Contents 읽기·쓰기 권한만 준 토큰
 *   USER_아이디     : 그 사람의 비밀번호 (10자 이상). 예) 속성 USER_pnl, 값에 비밀번호
 *                    사람마다 하나씩 만든다. 처음 로그인하면 값이 알아볼 수 없는 암호값으로 바뀐다.
 *                    잊어버렸으면 값을 새 비밀번호로 덮어쓰고, 그만 쓰게 하려면 속성을 지운다.
 * 문의 접수 스크립트와는 별개의 프로젝트로 만든다. 설치 방법은 admin-script/README.md
 */
var REPO = 'hebronworks/pnl';
var BRANCH = 'main';
var DATA = 'content/cases.json';
var IMAGES = 'public/cases/';
var SESSION_SEC = 21600; // 6시간
var MAX_FAILS = 5; // 아이디 하나당
var MAX_FAILS_ALL = 30; // 아이디를 바꿔 가며 찍어 보는 경우
var LOCK_SEC = 600;
var MIN_PASSWORD = 10;
var MAX_IMAGE = 4 * 1024 * 1024;

function doGet() {
  return reply({ ok: true, message: 'pnl admin' });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    if (req.action === 'login') return reply(login(cleanId(req.user), String(req.password || '')));
    var user = sessionUser(req.token);
    if (!user) return reply({ ok: false, code: 'auth', message: '다시 로그인해 주세요.' });
    if (req.action === 'logout') { CacheService.getScriptCache().remove('s:' + req.token); return reply({ ok: true }); }
    if (req.action === 'password') return reply(changePassword(user, String(req.password || ''), String(req.next || '')));
    // 누가 했는지는 공개 저장소에 남기지 않고 스크립트 실행 기록에만 남긴다
    if (req.action !== 'list') console.log(user + ' ' + req.action + ' ' + (req.id || (req.item && req.item.id) || ''));
    if (req.action === 'list') return reply({ ok: true, cases: readCases(head()) });
    if (req.action === 'save') return reply(change(function (list, files) { return saveCase(list, files, req.item, req.images || []); }));
    if (req.action === 'remove') return reply(change(function (list, files) { return removeCase(list, files, Number(req.id)); }));
    if (req.action === 'order') return reply(change(function (list) { return orderCases(list, req.ids || []); }));
    return reply({ ok: false, message: '알 수 없는 요청입니다.' });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, message: err.friendly ? err.message : '저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
  }
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function fail(message) {
  var err = new Error(message);
  err.friendly = true;
  throw err;
}

function prop(name) {
  var v = PropertiesService.getScriptProperties().getProperty(name);
  if (!v) fail('스크립트 속성 ' + name + ' 이(가) 비어 있습니다.');
  return v;
}

// ── 로그인 ──

function cleanId(v) {
  var id = String(v || '').trim().toLowerCase();
  return /^[a-z0-9._-]{2,30}$/.test(id) ? id : '';
}

function login(id, password) {
  var user = checkPassword(id, password);
  if (user.message) return { ok: false, message: user.message };
  var token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('s:' + token, id + '|' + mark(user.stored), SESSION_SEC);
  console.log(id + ' login');
  return { ok: true, token: token, cases: readCases(head()) };
}

/** 맞으면 { stored }, 틀리면 { message }. 아이디가 없는지 비밀번호가 틀렸는지는 알려 주지 않는다 */
function checkPassword(id, password) {
  var cache = CacheService.getScriptCache();
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var mine = Number(cache.get('f:' + id) || 0);
    var all = Number(cache.get('f*') || 0);
    if (mine >= MAX_FAILS || all >= MAX_FAILS_ALL) return { message: '여러 번 틀려 잠시 막혔습니다. 10분 뒤에 다시 시도해 주세요.' };
    var stored = id ? props.getProperty('USER_' + id) : null;
    var right = false;
    if (stored && stored.indexOf('h1:') === 0) {
      right = same(stored, hash(password, stored.split(':')[1]));
    } else {
      var made = hash(password, Utilities.getUuid()); // 없는 아이디도 같은 시간이 걸리게 한다
      if (stored && stored.length >= MIN_PASSWORD && same(digest(stored), digest(password))) {
        right = true;
        stored = made;
        props.setProperty('USER_' + id, stored);
      }
    }
    if (right) {
      cache.remove('f:' + id);
      return { stored: stored };
    }
    cache.put('f:' + id, String(mine + 1), LOCK_SEC);
    cache.put('f*', String(all + 1), LOCK_SEC);
    return { message: '아이디 또는 비밀번호가 맞지 않습니다.' };
  } finally {
    lock.releaseLock();
  }
}

/** 비밀번호를 바꾸거나 계정을 지우면 열려 있던 로그인도 모두 풀린다 */
function sessionUser(token) {
  if (!/^[0-9a-f-]{72}$/.test(String(token || ''))) return '';
  var v = CacheService.getScriptCache().get('s:' + token);
  if (!v) return '';
  var id = v.split('|')[0];
  var stored = PropertiesService.getScriptProperties().getProperty('USER_' + id);
  return stored && v === id + '|' + mark(stored) ? id : '';
}

function changePassword(id, password, next) {
  if (next.length < MIN_PASSWORD) fail('새 비밀번호는 ' + MIN_PASSWORD + '자 이상으로 정해 주세요.');
  if (next === password) fail('지금과 다른 비밀번호로 정해 주세요.');
  if (next.indexOf('h1:') === 0) fail('다른 비밀번호로 정해 주세요.');
  var user = checkPassword(id, password);
  if (user.message) return { ok: false, message: user.message.indexOf('막혔') >= 0 ? user.message : '지금 비밀번호가 맞지 않습니다.' };
  var stored = hash(next, Utilities.getUuid());
  PropertiesService.getScriptProperties().setProperty('USER_' + id, stored);
  var token = Utilities.getUuid() + Utilities.getUuid();
  CacheService.getScriptCache().put('s:' + token, id + '|' + mark(stored), SESSION_SEC);
  return { ok: true, token: token };
}

function digest(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
}

/** 되돌릴 수 없는 값으로 바꾼다. 많이 반복해서 하나씩 대입해 보기 어렵게 한다 */
function hash(password, salt) {
  var v = salt + password;
  for (var i = 0; i < 500; i++) v = digest(v + salt + password);
  return 'h1:' + salt + ':' + v;
}

function mark(stored) {
  return digest('session' + stored);
}

function same(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ── 사례 바꾸기 ──

function text(v, max) {
  return String(v == null ? '' : v).slice(0, max);
}

function saveCase(list, files, item, images) {
  if (!item) fail('내용이 없습니다.');
  var old = null;
  if (item.id) {
    old = list.filter(function (c) { return c.id === Number(item.id); })[0];
    if (!old) fail('이미 삭제된 사례입니다. 목록을 새로 열어 주세요.');
  }
  var id = old ? old.id : nextId(list);
  var names = {};
  images.forEach(function (img, i) {
    var data = String(img.data || '');
    if (!/^[A-Za-z0-9+\/=]+$/.test(data)) fail('사진을 읽지 못했습니다.');
    if (data.length * 0.75 > MAX_IMAGE) fail('사진이 너무 큽니다.');
    if (data.indexOf('/9j/') !== 0) fail('JPG 사진만 저장할 수 있습니다.');
    var name = id + '-' + Date.now() + '-' + i + '.jpg';
    names[img.key] = name;
    files.push({ path: IMAGES + name, data: data });
  });
  var known = old ? imagesOf(old) : [];
  function image(v) {
    if (!v) return '';
    if (names[v]) return names[v];
    if (known.indexOf(v) >= 0) return v;
    fail('사진을 찾지 못했습니다. 다시 올려 주세요.');
  }
  var next = {
    id: id,
    type: text(item.type, 40).trim(),
    result: text(item.result, 20).trim(),
    title: text(item.title, 100).trim(),
    date: /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : '',
    thumb: image(item.thumb),
    body: (item.body || []).slice(0, 100).map(function (b) {
      if (b.t === 'img') return { t: 'img', v: image(b.v) };
      return { t: b.t === 'h' ? 'h' : 'p', v: text(b.v, 10000).trim() };
    }).filter(function (b) { return b.v; }),
    hidden: Boolean(item.hidden)
  };
  if (!next.title || !next.type) fail('제목과 상황을 입력해 주세요.');
  dropImages(files, known, imagesOf(next));
  return {
    list: old ? list.map(function (c) { return c.id === id ? next : c; }) : [next].concat(list),
    message: '사례 ' + (old ? '수정' : '등록') + ': ' + id,
    id: id
  };
}

/** 지운 번호를 다시 쓰면 예전 주소가 다른 사례를 가리키므로, 쓴 적 있는 가장 큰 번호를 기억한다 */
function nextId(list) {
  var props = PropertiesService.getScriptProperties();
  var last = Number(props.getProperty('LAST_ID') || 0);
  list.forEach(function (c) { last = Math.max(last, c.id); });
  props.setProperty('LAST_ID', String(last + 1));
  return last + 1;
}

function removeCase(list, files, id) {
  var old = list.filter(function (c) { return c.id === id; })[0];
  if (!old) fail('이미 삭제된 사례입니다.');
  var props = PropertiesService.getScriptProperties();
  props.setProperty('LAST_ID', String(Math.max(id, Number(props.getProperty('LAST_ID') || 0))));
  dropImages(files, imagesOf(old), []);
  return { list: list.filter(function (c) { return c.id !== id; }), message: '사례 삭제: ' + id };
}

function orderCases(list, ids) {
  var rank = {};
  ids.forEach(function (id, i) { rank[id] = i; });
  var same = ids.length === list.length && list.every(function (c) { return rank[c.id] !== undefined; });
  if (!same) fail('목록이 그사이 바뀌었습니다. 새로 열어 주세요.');
  return { list: list.slice().sort(function (a, b) { return rank[a.id] - rank[b.id]; }), message: '사례 순서 변경' };
}

function imagesOf(c) {
  return [c.thumb].concat(c.body.filter(function (b) { return b.t === 'img'; }).map(function (b) { return b.v; })).filter(Boolean);
}

function dropImages(files, before, after) {
  before.forEach(function (name) {
    if (after.indexOf(name) < 0 && /^[\w.-]+$/.test(name)) files.push({ path: IMAGES + name, remove: true });
  });
}

// ── GitHub ──

function github(method, path, body, raw) {
  var res = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + path, {
    method: method,
    contentType: 'application/json',
    payload: body ? JSON.stringify(body) : undefined,
    headers: {
      Authorization: 'Bearer ' + prop('GITHUB_TOKEN'),
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    },
    muteHttpExceptions: true
  });
  var code = res.getResponseCode();
  if (code === 401 || code === 403) fail('GitHub 연결이 만료되었거나 권한이 없습니다. 홈페이지 담당자에게 알려 주세요.');
  if (code >= 300) throw new Error('GitHub ' + code + ' ' + path + ' ' + res.getContentText().slice(0, 300));
  return raw ? res.getContentText('UTF-8') : JSON.parse(res.getContentText('UTF-8'));
}

function head() {
  return github('get', '/git/ref/heads/' + BRANCH).object.sha;
}

function readCases(sha) {
  return JSON.parse(github('get', '/contents/' + DATA + '?ref=' + sha, null, true));
}

/** 글과 사진을 커밋 하나로 묶어 저장한다 */
function change(edit) {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var parent = head();
    var files = [];
    var result = edit(readCases(parent), files);
    var tree = [{ path: DATA, mode: '100644', type: 'blob', content: JSON.stringify(result.list, null, 2) + '\n' }];
    files.forEach(function (f) {
      var sha = f.remove ? null : github('post', '/git/blobs', { content: f.data, encoding: 'base64' }).sha;
      tree.push({ path: f.path, mode: '100644', type: 'blob', sha: sha });
    });
    var base = github('get', '/git/commits/' + parent).tree.sha;
    var made = github('post', '/git/trees', { base_tree: base, tree: tree });
    var commit = github('post', '/git/commits', { message: result.message, tree: made.sha, parents: [parent] });
    github('patch', '/git/refs/heads/' + BRANCH, { sha: commit.sha });
    return { ok: true, cases: result.list, id: result.id };
  } finally {
    lock.releaseLock();
  }
}

/** 편집기에서 한 번 실행해 권한을 허용하고 연결을 확인한다 */
function 연결확인() {
  var all = PropertiesService.getScriptProperties().getProperties();
  var users = Object.keys(all).filter(function (k) { return k.indexOf('USER_') === 0; });
  if (!users.length) throw new Error('USER_아이디 속성을 하나 이상 만들어 주세요.');
  users.forEach(function (k) {
    if (cleanId(k.slice(5)) !== k.slice(5)) throw new Error(k + ': 아이디는 영어 소문자와 숫자 2~30자로 정해 주세요.');
    if (all[k].length < MIN_PASSWORD) throw new Error(k + ': 비밀번호를 ' + MIN_PASSWORD + '자 이상으로 정해 주세요.');
  });
  console.log('연결되었습니다. 사례 ' + readCases(head()).length + '건, 계정 ' + users.length + '개');
}

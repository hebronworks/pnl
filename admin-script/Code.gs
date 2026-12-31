/**
 * 법무법인 피앤엘 성공사례 관리용 스크립트 (Google Apps Script 웹 앱)
 *
 * 홈페이지 /admin 에서 저장하면 이 스크립트가 GitHub 저장소의 content/cases.json 과
 * public/cases/ 사진을 바꾼다. 그러면 홈페이지가 자동으로 다시 만들어진다(1~3분).
 *
 * 스크립트 속성(프로젝트 설정)에 넣을 값
 *   GITHUB_TOKEN   : hebronworks/pnl 저장소만, Contents 읽기·쓰기 권한만 준 토큰
 *   ADMIN_PASSWORD : 관리자 비밀번호 (12자 이상)
 * 문의 접수 스크립트와는 별개의 프로젝트로 만든다. 설치 방법은 admin-script/README.md
 */
var REPO = 'hebronworks/pnl';
var BRANCH = 'main';
var DATA = 'content/cases.json';
var IMAGES = 'public/cases/';
var SESSION_SEC = 21600; // 6시간
var MAX_FAILS = 10;
var MAX_IMAGE = 4 * 1024 * 1024;

function doGet() {
  return reply({ ok: true, message: 'pnl admin' });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    if (req.action === 'login') return reply(login(String(req.password || '')));
    if (!CacheService.getScriptCache().get('s:' + req.token)) return reply({ ok: false, code: 'auth', message: '다시 로그인해 주세요.' });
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

function login(password) {
  var cache = CacheService.getScriptCache();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var fails = Number(cache.get('fails') || 0);
    if (fails >= MAX_FAILS) return { ok: false, message: '여러 번 틀려 잠시 막혔습니다. 10분 뒤에 다시 시도해 주세요.' };
    if (digest(password) !== digest(prop('ADMIN_PASSWORD'))) {
      cache.put('fails', String(fails + 1), 600);
      return { ok: false, message: '비밀번호가 맞지 않습니다.' };
    }
    cache.remove('fails');
  } finally {
    lock.releaseLock();
  }
  var token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('s:' + token, '1', SESSION_SEC);
  return { ok: true, token: token, cases: readCases(head()) };
}

function digest(text) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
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
  prop('ADMIN_PASSWORD');
  console.log('연결되었습니다. 사례 ' + readCases(head()).length + '건');
}

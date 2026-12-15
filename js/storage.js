/* 저장 담당 (이 파일 하나만 바꾸면 저장 장소를 바꿀 수 있어요)
   - 모든 데이터는 먼저 이 기기(localStorage)에 저장돼요.
   - 구글 드라이브를 연결하면 드라이브의 「월넷 프롬프트 스튜디오」 폴더 안 prompts.json과 맞춰요.
   - 권한은 drive.file: 이 앱이 만든 파일만 보고 고칠 수 있어요.
   - 같은 프롬프트를 두 기기에서 고쳤다면 나중에 고친 쪽이 남아요.
   - 나중에 Supabase로 바꿀 때는 아래 Storage가 내보내는 함수(load, save, connect, syncNow …)만
     같은 이름으로 다시 만들면 됩니다. 화면 코드(app.js)는 그대로 둬도 돼요. */
(function () {
  const KEY = 'pw2-data';
  const CFG_KEY = 'pw2-sync';
  const SCOPE = 'https://www.googleapis.com/auth/drive.file';
  const FOLDER = '월넷 프롬프트 스튜디오';
  const FILE = 'prompts.json';
  const API = 'https://www.googleapis.com/drive/v3';
  const UP = 'https://www.googleapis.com/upload/drive/v3';
  const FORMAT = 'prompt-studio';

  /* ---------- 기기 저장 ---------- */
  let state = null;
  function blank() { return { prompts: [], tombs: {}, prefs: {} }; }
  function load() {
    try { state = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { state = null; }
    if (!state || !Array.isArray(state.prompts)) state = blank();
    state.tombs = state.tombs || {}; state.prefs = state.prefs || {};
    return state;
  }
  let saveTimer = null;
  function writeLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { emit('quota'); return false; }
  }
  // 고칠 때마다 부르면 돼요. 기기에는 바로, 드라이브에는 3초 뒤에 저장해요.
  function save() { const ok = writeLocal(); clearTimeout(saveTimer); saveTimer = setTimeout(() => syncNow(false), 3000); return ok; }

  /* ---------- 상태 알림 ---------- */
  const watchers = new Set();
  let status = 'off', lastError = '';
  function emit(kind) { watchers.forEach((fn) => fn(kind)); }
  function setStatus(s, err) { status = s; lastError = err || ''; emit('status'); }
  function onChange(fn) { watchers.add(fn); return () => watchers.delete(fn); }

  /* ---------- 드라이브 설정 ---------- */
  let cfg = {};
  try { cfg = JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch (_) { cfg = {}; }
  /* 기록장(ict-notes)과 같은 구글 OAuth 클라이언트 ID. duulnet-dev.github.io 주소에서 동작해요. */
  const DEFAULT_CLIENT_ID = '479052168598-ma64d5d88lfq4rcjdci3j5pi0gajigp5.apps.googleusercontent.com';
  if (!cfg.clientId) delete cfg.clientId;
  cfg = Object.assign({ clientId: DEFAULT_CLIENT_ID, connected: false, fileId: null, lastSyncAt: null }, cfg);
  const saveCfg = () => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {} };
  function label() {
    if (!cfg.connected) return '이 기기에만 저장 중';
    return ({ off: '이 기기에만 저장 중', login: '드라이브 다시 연결 (눌러서)', syncing: '드라이브에 저장 중…', ok: '드라이브 저장됨', offline: '인터넷 없음 · 기기에 저장됨', error: '드라이브 오류 (눌러서 다시)' })[status] || '';
  }

  /* ---------- 구글 로그인 ---------- */
  let token = null, tokenExp = 0, gisPromise = null, busy = false, again = false;
  const isHttps = () => location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  const hasToken = () => token && Date.now() < tokenExp - 60000;
  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (gisPromise) return gisPromise;
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { gisPromise = null; reject(new Error('구글 로그인 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')); };
      document.head.appendChild(s);
    });
    return gisPromise;
  }
  async function login(firstTime) {
    if (!isHttps()) throw new Error('구글 로그인은 https 주소에서만 돼요. 인터넷 주소로 연 앱에서 연결해 주세요.');
    if (!cfg.clientId) throw new Error('먼저 설정에서 구글 클라이언트 ID를 넣어 주세요.');
    await loadGis();
    return new Promise((resolve, reject) => {
      const client = google.accounts.oauth2.initTokenClient({
        client_id: cfg.clientId, scope: SCOPE,
        callback: (r) => {
          if (r.error) return reject(new Error('구글 연결이 취소되었거나 실패했어요. (' + r.error + ')'));
          if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return reject(new Error('드라이브 권한에 체크해 주셔야 저장할 수 있어요.'));
          token = r.access_token; tokenExp = Date.now() + (r.expires_in || 3600) * 1000; resolve();
        },
        error_callback: (e) => reject(new Error(e && e.type === 'popup_closed' ? '로그인 창이 닫혔어요.' : '로그인 창을 열지 못했어요. 팝업 차단을 풀어 주세요.')),
      });
      client.requestAccessToken({ prompt: firstTime ? 'consent' : '' });
    });
  }

  /* ---------- 드라이브 파일 ---------- */
  async function api(url, opts) {
    opts = opts || {};
    const res = await fetch(url, Object.assign({}, opts, { headers: Object.assign({ Authorization: 'Bearer ' + token }, opts.headers) }));
    if (res.status === 401) { token = null; const e = new Error('login'); e.login = true; throw e; }
    if (!res.ok) throw new Error('드라이브 응답 오류 ' + res.status);
    return res;
  }
  async function findOne(q) {
    const r = await (await api(API + '/files?spaces=drive&fields=files(id)&q=' + encodeURIComponent(q + ' and trashed=false'))).json();
    return r.files && r.files[0] ? r.files[0] : null;
  }
  async function ensureFile() {
    if (cfg.fileId) {
      try { const m = await (await api(API + '/files/' + cfg.fileId + '?fields=id,trashed')).json(); if (!m.trashed) return cfg.fileId; }
      catch (e) { if (e.login) throw e; }
      cfg.fileId = null;
    }
    let folder = await findOne(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder'`);
    if (!folder) folder = await (await api(API + '/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: FOLDER, mimeType: 'application/vnd.google-apps.folder' }) })).json();
    let file = await findOne(`name='${FILE}' and '${folder.id}' in parents`);
    if (!file) {
      const meta = { name: FILE, parents: [folder.id], mimeType: 'application/json', description: '월넷 프롬프트 스튜디오 앱의 저장 파일이에요. 지우거나 고치지 마세요.' };
      const b = 'pw' + Math.random().toString(36).slice(2);
      const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n{}\r\n--${b}--`;
      file = await (await api(UP + '/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body })).json();
    }
    cfg.fileId = file.id; saveCfg(); return file.id;
  }

  /* ---------- 합치기: 아이디별로 나중에 고친 쪽이 이겨요 ---------- */
  function merge(local, remote) {
    const tombs = Object.assign({}, remote.tombs || {});
    Object.entries(local.tombs || {}).forEach(([id, t]) => { if (!tombs[id] || tombs[id] < t) tombs[id] = t; });
    const byId = new Map();
    (remote.prompts || []).forEach((p) => byId.set(p.id, p));
    local.prompts.forEach((p) => { const r = byId.get(p.id); if (!r || (p.updatedAt || '') >= (r.updatedAt || '')) byId.set(p.id, p); });
    const prompts = [...byId.values()].filter((p) => !tombs[p.id] || tombs[p.id] < (p.updatedAt || ''));
    const prefs = Object.assign({}, remote.prefs || {}, local.prefs || {});
    // 내 옵션은 기기끼리 합쳐요 (추가는 모두 모으고, 지운 건 지운 채로)
    const lo = (local.prefs || {}).myOpts, ro = (remote.prefs || {}).myOpts;
    if (lo || ro) {
      const items = new Map(); [...((ro || {}).items || []), ...((lo || {}).items || [])].forEach((c) => items.set(c.id, c));
      prefs.myOpts = { items: [...items.values()], dels: Object.assign({}, (ro || {}).dels, (lo || {}).dels) };
    }
    return { prompts, tombs, prefs };
  }
  const sig = (s) => s.prompts.map((p) => p.id + '@' + p.updatedAt).sort().join('|') + JSON.stringify(s.tombs) + JSON.stringify(((s.prefs || {}).myOpts) || null);

  async function syncNow(interactive) {
    if (!cfg.connected) return;
    if (busy) { again = true; return; }
    if (!navigator.onLine) { setStatus('offline'); return; }
    if (!hasToken()) {
      if (!interactive) { setStatus('login'); return; }
      try { await login(false); } catch (e) { setStatus('login', e.message); throw e; }
    }
    busy = true; setStatus('syncing');
    try {
      const id = await ensureFile();
      const text = await (await api(API + '/files/' + id + '?alt=media')).text();
      let remote = {}; try { remote = JSON.parse(text || '{}'); } catch (_) { remote = {}; }
      const merged = merge(state, remote);
      const changedHere = sig(merged) !== sig(state);
      const changedThere = sig(merged) !== sig({ prompts: remote.prompts || [], tombs: remote.tombs || {}, prefs: remote.prefs || {} });
      if (changedThere || !remote.format) {
        const body = JSON.stringify({ app: '월넷 프롬프트 스튜디오', format: FORMAT, version: 1, savedAt: new Date().toISOString(), prompts: merged.prompts, tombs: merged.tombs, prefs: merged.prefs });
        await api(UP + '/files/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
      }
      if (changedHere) { state.prompts = merged.prompts; state.tombs = merged.tombs; state.prefs = merged.prefs; writeLocal(); emit('data'); }
      cfg.lastSyncAt = new Date().toISOString(); saveCfg();
      setStatus('ok');
    } catch (e) {
      console.error(e);
      if (e.login) setStatus('login'); else if (!navigator.onLine) setStatus('offline'); else setStatus('error', e.message);
      if (interactive) throw e;
    } finally {
      busy = false;
      if (again) { again = false; setTimeout(() => syncNow(false), 1500); }
    }
  }
  async function connect(clientId) {
    cfg.clientId = (clientId || cfg.clientId || '').trim(); saveCfg();
    await login(true);
    cfg.connected = true; cfg.fileId = null; saveCfg();
    await syncNow(true);
  }
  function disconnect() {
    if (token && window.google && google.accounts) { try { google.accounts.oauth2.revoke(token, () => {}); } catch (_) {} }
    token = null; cfg.connected = false; cfg.fileId = null; saveCfg(); setStatus('off');
  }
  window.addEventListener('online', () => syncNow(false));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(false); });

  /* ---------- 백업 파일 ---------- */
  function exportJson() {
    return JSON.stringify({ app: '월넷 프롬프트 스튜디오', format: FORMAT, version: 1, savedAt: new Date().toISOString(), prompts: state.prompts, tombs: state.tombs, prefs: state.prefs }, null, 1);
  }
  function importJson(text) {
    const d = JSON.parse(text);
    if (!d || !Array.isArray(d.prompts)) throw new Error('월넷 프롬프트 스튜디오 백업 파일이 아니에요.');
    const merged = merge(state, d);
    state.prompts = merged.prompts; state.tombs = merged.tombs; state.prefs = merged.prefs; save(); emit('data');
    return d.prompts.length;
  }

  window.Storage2 = {
    load, save, onChange, exportJson, importJson,
    connect, disconnect, syncNow,
    get state() { return state; },
    get status() { return status; }, get lastError() { return lastError; },
    get connected() { return cfg.connected; }, get clientId() { return cfg.clientId; },
    get lastSyncAt() { return cfg.lastSyncAt; }, label,
  };
})();

/* 월넷 프롬프트 스튜디오 v1 (클로드판) 화면 */
(function () {
  const APP_VERSION = '1.6.0';
  const { CATS, DATA } = window.SEED;
  const S = window.Storage2, B = window.Builder;
  const SEED_AT = '2026-12-15T00:00:00.000Z';
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => new Date().toISOString();
  const SLOT = /\[\[([^:\]]+)(?::([^\]]*))?\]\]/g;  /* [[이름:기본값]] 또는 [[이름]] */
  const plain = (p, v) => String(p || '').replace(SLOT, (m, k, d) => (v && v[k]) || d || `[${k}]`);
  const hi = (p, v) => esc(p).replace(SLOT, (m, k, d) => `<mark>${v && v[k] ? esc(v[k]) : (d || `[${k}]`)}</mark>`);
  const slots = (p) => [...String(p || '').matchAll(SLOT)].map((m) => ({ k: m[1], v: m[2] || '' })).filter((s, i, a) => a.findIndex((x) => x.k === s.k) === i);
  const MODEL_KO = Object.fromEntries(B.MODELS.map((m) => [m.k, m.ko]));
  const fmtDate = (s) => (s ? new Date(s).toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' }) : '');

  /* ---------- 데이터 ---------- */
  const st = S.load();
  if (!st.prompts.length && !st.prefs.seeded) {
    st.prompts = DATA.map((d) => ({
      id: d.id, title: d.ko, en: d.en || '', category: d.cat, prompt: d.prompt, desc: d.desc || '',
      model: d.cat === '시네마' ? 'video' : 'gpt', tags: d.tags || [], folder: '', favorite: false,
      images: d.noimg ? [] : ['img/' + d.id + '.jpg'], versions: [], vals: {}, builtin: true,
      createdAt: SEED_AT, updatedAt: SEED_AT,
    }));
    st.prefs.seeded = true; S.save();
  }
  /* 샘플 업데이트 (v1.3): 새 샘플은 추가하고, 직접 고치지 않은 기본 샘플은 새 프롬프트로 바꿔요. 지운 샘플은 다시 넣지 않아요. */
  (function upgradeSeed() {
    let n = 0; const tombs = S.state.tombs || {};
    DATA.forEach((d) => {
      if (tombs[d.id]) return;
      const p = S.state.prompts.find((x) => x.id === d.id), img = d.noimg ? null : 'img/' + d.id + '.jpg';
      if (!p) {
        S.state.prompts.push({ id: d.id, title: d.ko, en: d.en || '', category: d.cat, prompt: d.prompt, desc: d.desc || '',
          model: d.cat === '시네마' ? 'video' : 'gpt', tags: d.tags || [], folder: '', favorite: false, images: img ? [img] : [],
          versions: [], vals: {}, builtin: true, createdAt: now(), updatedAt: now() }); n++; return;
      }
      if (!p.builtin || (p.versions || []).length || p.prompt === d.prompt) return;
      Object.assign(p, { title: d.ko, en: d.en || '', category: d.cat, prompt: d.prompt, desc: d.desc || '', tags: d.tags || [] });
      const mine = (p.images || []).filter((u) => !/^img\//.test(u));
      p.images = img ? mine.concat(img) : mine; p.updatedAt = now(); n++;
    });
    /* v1.6: 기본 모델을 GPT 이미지로. 손대지 않은 기본 샘플의 나노바나나 표시를 GPT로 한 번만 바꿔요. */
    if (!S.state.prefs.gptDefault) {
      S.state.prompts.forEach((p) => { if (p.builtin && p.model === 'nano' && !(p.versions || []).length) p.model = 'gpt'; });
      S.state.prefs.gptDefault = true; n++;
    }
    if (n) S.save();
  })();
  const all = () => S.state.prompts;
  const find = (id) => all().find((p) => p.id === id);
  function touch(p) { p.updatedAt = now(); S.save(); }
  function newId() { const n = all().filter((p) => /^MY-\d+$/.test(p.id)).reduce((m, p) => Math.max(m, +p.id.slice(3)), 0) + 1; return 'MY-' + String(n).padStart(3, '0'); }
  function addPrompt(o) {
    const p = Object.assign({ id: newId(), title: '제목 없는 프롬프트', en: '', category: CATS[0], prompt: '', desc: '', model: 'gpt', tags: [], folder: '', favorite: false, images: [], versions: [], vals: {}, createdAt: now(), updatedAt: now() }, o);
    all().push(p); S.save(); return p;
  }
  function removePrompt(id) { S.state.prompts = all().filter((p) => p.id !== id); S.state.tombs[id] = now(); S.save(); }
  const cats = () => [...new Set(CATS.concat(all().map((p) => p.category).filter(Boolean)))];
  const folders = () => [...new Set(all().map((p) => p.folder).filter(Boolean))].sort();

  /* ---------- 화면 상태 ---------- */
  let cat = '전체', q = '', cmp = [];
  const toastEl = $('#toast');
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('show'); clearTimeout(toastEl._t); toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2000); }
  async function copy(t, msg) {
    try { await navigator.clipboard.writeText(t); toast(msg || '프롬프트를 복사했어요'); }
    catch (_) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} a.remove(); toast(ok ? '프롬프트를 복사했어요' : '복사가 막혀 있어요. 직접 선택해 주세요'); }
  }
  function thumb(p, cls) {
    const src = (p.images || [])[0];
    return src ? `<img class="${cls || ''}" src="${esc(src)}" alt="${esc(p.title)} 결과 이미지" loading="lazy">`
      : `<div class="noimg ${cls || ''}"><span>${esc((p.title || '?').slice(0, 1))}</span><small>결과 이미지 없음</small></div>`;
  }
  function shrink(file, max, cb) {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, max / im.width); const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/jpeg', 0.82)); }; im.src = r.result; };
    r.readAsDataURL(file);
  }

  const shrinkP = (f, max) => new Promise((ok) => shrink(f, max || 900, ok));
  /* 끌어다 놓은 것에서 이미지 파일 찾기 (파일, 또는 다른 웹페이지에서 끈 이미지 주소) */
  async function dropImage(dt) {
    const f = [...(dt.files || [])].find((x) => x.type.startsWith('image/'));
    if (f) return f;
    const url = (dt.getData('text/uri-list') || '').split('\n').find((u) => /^https?:|^data:/.test(u)) || (/<img[^>]+src="([^"]+)"/.exec(dt.getData('text/html') || '') || [])[1];
    if (!url) return null;
    try { const b = await (await fetch(url)).blob(); if (b.type.startsWith('image/')) return b; } catch (_) {}
    toast('그 사이트 이미지는 바로 못 가져와요. 내려받은 파일을 끌어다 놓아 주세요'); return null;
  }
  /* 끌어다 놓기 + 눌러서 파일 선택 영역 */
  function dropZone(el, onFile) {
    if (!el) return;
    const inp = el.querySelector('input[type=file]');
    if (inp) inp.onchange = (e) => { const f = e.target.files[0]; if (f) onFile(f); e.target.value = ''; };
    el.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('over'); });
    el.addEventListener('dragleave', () => el.classList.remove('over'));
    el.addEventListener('drop', async (e) => { e.preventDefault(); e.stopPropagation(); el.classList.remove('over'); const f = await dropImage(e.dataTransfer); if (f) onFile(f); });
  }

  /* ---------- 사이드바·아래 탭 ---------- */
  function route() { const h = location.hash.replace(/^#\/?/, ''); const [a, ...rest] = h.split('/'); return { name: a || 'all', arg: decodeURIComponent(rest.join('/')) }; }
  function renderNav() {
    const r = route(), n = all();
    const item = (href, label, count, on) => `<a class="nav ${on ? 'on' : ''}" href="${href}">${label}${count != null ? `<i>${count}</i>` : ''}</a>`;
    $('#side').innerHTML = `<a class="logo" href="#/all">월넷 프롬프트<br><span>스튜디오</span></a>
      <div class="sec">라이브러리</div>
      ${item('#/all', '전체 프롬프트', n.length, r.name === 'all')}
      ${item('#/mine', '내 프롬프트', n.filter((p) => !p.builtin).length, r.name === 'mine')}
      ${item('#/fav', '즐겨찾기', n.filter((p) => p.favorite).length, r.name === 'fav')}
      ${folders().length ? `<div class="sec">폴더</div>${folders().map((f) => item('#/folder/' + encodeURIComponent(f), esc(f), n.filter((p) => p.folder === f).length, r.name === 'folder' && r.arg === f)).join('')}` : ''}
      <div class="sec">도구</div>
      ${item('#/builder', '프롬프트 조립기', null, r.name === 'builder')}
      ${item('#/extract', '사진으로 프롬프트 뽑기', null, r.name === 'extract')}
      ${item('#/settings', '설정·백업', null, r.name === 'settings')}
      <button class="sidebtn" data-act="new"><b>＋ 새 프롬프트</b>직접 쓰거나 결과 이미지를 붙여 저장해요</button>
      <button class="syncpill" data-act="sync"><span class="dot ${S.connected ? S.status : 'off'}"></span>${esc(S.label())}</button>
      <div class="ver">v${APP_VERSION}</div>`;
    const tab = (href, label, icon, on) => `<a href="${href}" class="${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${icon}<span>${label}</span></a>`;
    $('#tabbar').innerHTML =
      tab('#/all', '갤러리', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>', ['all', 'p'].includes(r.name)) +
      tab('#/builder', '조립기', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h10M4 18h6"/><circle cx="18" cy="16" r="3"/></svg>', r.name === 'builder') +
      tab('#/extract', '사진 뽑기', '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="12" cy="12" r="3.5"/><path d="M8 5l1.5-2h5L16 5"/></svg>', r.name === 'extract') +
      tab('#/mine', '내 것', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>', ['mine', 'fav', 'folder'].includes(r.name)) +
      tab('#/settings', '설정', '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>', r.name === 'settings');
  }

  /* ---------- 갤러리 ---------- */
  function listFor(r) {
    let L = all().slice();
    if (r.name === 'mine') L = L.filter((p) => !p.builtin);
    if (r.name === 'fav') L = L.filter((p) => p.favorite);
    if (r.name === 'folder') L = L.filter((p) => p.folder === r.arg);
    return L;
  }
  function gallery(r) {
    const base = listFor(r);
    let L = cat === '전체' ? base : base.filter((p) => p.category === cat);
    if (q) { const s = q.toLowerCase(); L = L.filter((p) => [p.title, p.en, p.category, p.desc, p.descEn, p.folder, plain(p.prompt), plain(p.promptKo), (p.tags || []).join(' '), (p.tagsEn || []).join(' ')].join(' ').toLowerCase().includes(s)); }
    L.sort((a, b) => (b.favorite - a.favorite) || (a.builtin === b.builtin ? (b.updatedAt || '').localeCompare(a.updatedAt || '') : a.builtin ? 1 : -1));
    const title = { all: '전체 프롬프트', mine: '내 프롬프트', fav: '즐겨찾기', folder: '폴더 · ' + r.arg }[r.name] || '전체 프롬프트';
    const cs = ['전체', ...cats().filter((c) => base.some((p) => p.category === c))];
    if (!cs.includes(cat)) cat = '전체';
    $('#main').innerHTML = `
      <div class="top"><label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input id="q" type="search" placeholder="분위기로 검색해 보세요 (예: 햇살, 데님, 필름, 카페)" value="${esc(q)}" aria-label="검색"></label>
        <button class="btn ${cmp.length ? 'on' : ''}" data-act="cmp">⇆ 비교하기 ${cmp.length}</button>
        <a class="btn" href="#/extract">📷 사진으로 뽑기</a><button class="btn dark" data-act="new">＋ 새 프롬프트</button></div>
      ${r.name === 'mine' ? `<div class="chips mlinks"><a class="tab on" href="#/mine">내 프롬프트</a><a class="tab" href="#/fav">즐겨찾기</a>${folders().map((f) => `<a class="tab" href="#/folder/${encodeURIComponent(f)}">${esc(f)}</a>`).join('')}</div>` : ''}
      <div class="tabs" role="group" aria-label="카테고리">${cs.map((c) => `<button class="tab ${c === cat ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}<i>${c === '전체' ? base.length : base.filter((p) => p.category === c).length}</i></button>`).join('')}</div>
      <div class="note">${esc(title)} · ${L.length}개 · 카드를 누르면 상세, ★로 즐겨찾기</div>
      ${L.length ? `<div class="grid">${L.map(card).join('')}</div>` : `<div class="empty">${r.name === 'mine' ? '아직 내 프롬프트가 없어요. "새 프롬프트"나 조립기의 "저장"으로 만들어 보세요.' : r.name === 'fav' ? '카드의 ★를 눌러 즐겨찾기에 담아 보세요.' : '검색 결과가 없어요. 다른 단어로 찾아보세요.'}</div>`}`;
    const qi = $('#q');
    qi.oninput = () => { q = qi.value; const pos = qi.selectionStart; gallery(r); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
  }
  function card(p) {
    return `<article class="card"><a class="thumb" href="#/p/${encodeURIComponent(p.id)}" aria-label="${esc(p.title)} 자세히 보기">${thumb(p)}<span class="badge">${esc(MODEL_KO[p.model] || '')}</span></a>
      <button class="star ${p.favorite ? 'on' : ''}" data-fav="${esc(p.id)}" aria-label="즐겨찾기" aria-pressed="${p.favorite}">★</button>
      <div class="cbody"><h3>${esc(p.title)}</h3><p>${esc(p.category)}${p.folder ? ' · ' + esc(p.folder) : ''}</p>
      <div class="row"><button class="mini" data-copy="${esc(p.id)}">복사</button><button class="mini ${cmp.includes(p.id) ? 'on' : ''}" data-cmp="${esc(p.id)}">${cmp.includes(p.id) ? '비교 중' : '비교'}</button><button class="mini go" data-build="${esc(p.id)}">조립기로</button></div></div></article>`;
  }

  /* ---------- 상세 ---------- */
  const AI = [['ChatGPT', 'https://chatgpt.com/'], ['Gemini', 'https://gemini.google.com/app'], ['Midjourney', 'https://www.midjourney.com/imagine'], ['Higgsfield', 'https://higgsfield.ai/'], ['Magnific', 'https://magnific.ai/']];
  /* 모델별로 다듬기: GPT는 비율 문장 + 글자 금지, 나노바나나는 미모·임팩트 과장 문구를 더해 약점을 메우고, 미드저니는 --ar/--no로 바꿔요. */
  const RATIO = /\b(9:16|16:9|4:5|5:4|3:4|4:3|2:3|3:2|1:1|21:9)\b/;
  const RATIO_WORD = { '9:16': 'tall vertical 9:16', '16:9': 'wide horizontal 16:9', '4:5': 'vertical 4:5', '5:4': 'horizontal 5:4', '3:4': 'vertical 3:4', '4:3': 'horizontal 4:3', '2:3': 'vertical 2:3', '3:2': 'horizontal 3:2', '1:1': 'square 1:1', '21:9': 'ultra-wide 21:9' };
  function forModel(txt, m) {
    const t = txt.trim().replace(/\s+/g, ' '), r = (t.match(RATIO) || [])[1], hasText = /infographic|typograph|title|caption|label|poster|text in korean|korean text|lettering/i.test(t);
    const noTxt = hasText ? '' : ' No text, no letters, no signs, no watermark.';
    const lead = /^(create|generate|make|draw|design)\b/i.test(t);
    if (m === 'gpt') return lead ? t.replace(/\.?$/, '.') + noTxt : (r ? `Create a ${RATIO_WORD[r]} image. ` : 'Create an image. ') + t.replace(/\.?$/, '.') + noTxt;
    if (m === 'nano') return (r && !lead ? `Generate a ${RATIO_WORD[r]} image. ` : '') + t.replace(/\.?$/, '.') + ' Make it stunning: idealized editorial-level beauty, flawless striking features, high visual impact, rich vivid colors, dense intricate detail, magazine-cover quality.' + noTxt;
    if (m === 'mj') { const body = t.replace(/,?\s*\b(9:16|16:9|4:5|5:4|3:4|4:3|2:3|3:2|1:1|21:9)\b(\s*(aspect ratio|ratio))?/g, '').replace(/,?\s*\b4K\b/gi, '').replace(/[\s,.]+$/, ''); return `${body}, ultra detailed${r ? ' --ar ' + r : ''}${hasText ? '' : ' --no text, letters, watermark'}`; }
    return t;
  }
  const aiLinks = () => `<div class="ailinks"><span>바로 열기</span>${AI.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div>`;
  /* 결과 이미지 넣기 (파일 선택, Ctrl+V 붙여 넣기 같이 써요) */
  function addResultImage(p, f) { shrink(f, 900, (url) => { p.images = [url].concat(p.images || []).slice(0, 8); touch(p); toast('결과 이미지를 추가했어요'); detail(p.id); }); }
  document.addEventListener('paste', (e) => {
    if (route().name === 'extract' && !(dlg && dlg.open)) {
      const it = [...((e.clipboardData || {}).items || [])].find((x) => x.type && x.type.startsWith('image/'));
      if (it) { e.preventDefault(); shrinkP(it.getAsFile(), 1280).then((u) => { ex.img = u; ex.res = null; ex.err = ''; ex.step = 0; extractPage(); exRun(); }); }
      return;
    }
    if (route().name !== 'p' || (dlg && dlg.open)) return;
    const f = [...((e.clipboardData || {}).items || [])].find((it) => it.type && it.type.startsWith('image/'));
    const p = f && find(route().arg); if (!p) return;
    e.preventDefault(); addResultImage(p, f.getAsFile());
  });
  const FACE_TXT = '첨부한 사진 속 인물과 같은 사람이 나오게 해 줘. 얼굴 생김새, 이목구비, 피부톤, 헤어는 사진과 똑같이 유지하고, 옷차림·포즈·장소·조명은 아래 프롬프트대로 그려 줘.';
  const REF_TXT = '첨부한 사진을 참고해서 만들어 줘. 인물의 얼굴 느낌, 헤어, 분위기, 조명, 색감, 구도를 사진과 최대한 비슷하게 살리고, 아래 프롬프트 내용대로 그려 줘.';
  const REV_TXT = '첨부한 사진을 그대로 다시 만들 수 있도록 아주 자세한 영어 이미지 생성 프롬프트를 써 줘. 인물(나이대, 얼굴 생김새, 헤어, 메이크업, 표정), 의상, 포즈, 장소와 배경, 조명의 방향과 색, 카메라 렌즈와 구도, 색감과 화풍을 모두 넣어서 한 문단으로 써 줘. 그 아래에 한국어 설명도 짧게 붙여 줘.';
  const GEM = 'https://gemini.google.com/app', GPT = 'https://chatgpt.com/';
  function pngOf(src) {
    return fetch(src).then((r) => r.blob()).then((b) => createImageBitmap(b)).then((bm) => new Promise((ok) => {
      const c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); c.toBlob(ok, 'image/png');
    }));
  }
  function copyImg(src) {
    if (!src || !navigator.clipboard || !window.ClipboardItem) return Promise.reject();
    return navigator.clipboard.write([new ClipboardItem({ 'image/png': pngOf(src) })]);
  }
  function detail(id) {
    const p = find(id); if (!p) { location.hash = '#/all'; return; }
    p.vals = p.vals || {};
    const sl = slots(p.prompt), sim = all().filter((y) => y.category === p.category && y.id !== p.id).slice(0, 6);
    const imgs = p.images || [];
    $('#main').innerHTML = `<button class="btn back" data-act="back">← 갤러리로</button>
    <div class="detail"><div class="col">
      <div class="big">${thumb(p)}</div>
      <div class="thumbs">${imgs.map((src, i) => `<div class="tb res ${i === 0 ? 'on' : ''}"><button class="tbm" data-main="${i}" aria-label="${i + 1}번째 결과를 대표로"><img src="${esc(src)}" alt=""></button><button class="x" data-delimg="${i}" aria-label="${i + 1}번째 결과 이미지 삭제" title="삭제">×</button></div>`).join('')}
        <label class="tb add" id="resZone"><b>＋</b>결과 추가<small>끌어다 놓기·Ctrl+V도 돼요</small><input type="file" accept="image/*" id="upImg" hidden></label></div>
      ${imgs.length ? '<p class="note">작은 사진을 누르면 대표 이미지가 바뀌어요.</p>' : ''}
      <div class="box refbox" id="refZone"><h3>참고 사진 <small>얼굴·스타일을 따라 할 사진 (끌어다 놓기 가능)</small></h3>
        <div class="thumbs">${(p.refs || []).map((src, i) => `<div class="tb ref"><img src="${esc(src)}" alt="참고 사진 ${i + 1}"><button class="x" data-delref="${i}" aria-label="참고 사진 빼기">×</button></div>`).join('')}
        ${(p.refs || []).length < 3 ? '<label class="tb add"><b>＋</b>참고 사진<small>끌어다 놓거나 눌러서 선택</small><input type="file" accept="image/*" hidden></label>' : ''}</div>
        ${(p.refs || []).length ? '<p class="note">"사진과 함께 쓰기"를 누르면 이 사진의 얼굴을 유지하라는 문장이 붙어요.</p>' : ''}</div>
      <div class="box"><h3>이 스타일은요</h3><div>${esc(p.desc || '설명이 없어요. "편집"에서 적어 보세요.')}</div></div>
      <div class="box"><h3>버전 기록 <small>프롬프트를 고칠 때마다 남아요</small></h3>
        ${(p.versions || []).length ? `<ol class="vers">${p.versions.slice().reverse().map((v, i) => `<li><span>v${p.versions.length - i} · ${fmtDate(v.at)}</span><button class="link" data-restore="${p.versions.length - 1 - i}">이 버전으로 되돌리기</button><code>${esc(plain(v.prompt).slice(0, 120))}…</code></li>`).join('')}</ol>` : '<p class="note" style="margin:0">아직 고친 기록이 없어요.</p>'}</div>
    </div>
    <div class="col">
      <div class="box dh"><div class="note">${esc(p.id)} · ${esc(p.category)}${p.folder ? ' · 폴더 ' + esc(p.folder) : ''} · ${esc(MODEL_KO[p.model] || '')}</div>
        <h1>${esc(p.title)}</h1>${p.en ? `<div class="en">${esc(p.en)}</div>` : ''}
        <div class="tags">${(p.tags || []).map((t) => `<span>#${esc(t)}</span>`).join('')}</div>
        <div class="acts"><button class="btn ${p.favorite ? 'on' : ''}" data-fav="${esc(p.id)}" aria-pressed="${p.favorite}">${p.favorite ? '★ 즐겨찾기됨' : '☆ 즐겨찾기'}</button>
          <button class="btn ${cmp.includes(p.id) ? 'on' : ''}" data-cmp="${esc(p.id)}">⇆ 비교 담기</button>
          <button class="btn" data-edit="${esc(p.id)}">편집</button><button class="btn" data-del="${esc(p.id)}">삭제</button></div></div>
      <div class="box"><h3>프롬프트 <small>주황색 부분은 아래 칸에서 바꿀 수 있어요</small></h3>
        <div class="out" id="pOut">${hi(p.prompt, p.vals)}</div>
        <details class="kowrap" open><summary id="pKoT">한국어 번역</summary><div class="ko" id="pKo">번역하는 중…</div></details>
        ${sl.length ? `<div class="slots">${sl.map((s) => { const raw = (p.valsIn || {})[s.k] ?? p.vals[s.k] ?? ''; return `<label for="s_${esc(s.k)}">${esc(s.k)}</label><div><input class="inp ${raw ? 'hot' : ''}" id="s_${esc(s.k)}" data-slot="${esc(s.k)}" placeholder="${esc(s.v)}" value="${esc(raw)}"><small class="trh" data-h="${esc(s.k)}"></small></div>`; }).join('')}</div>
          <p class="note">칸에 한글로 쓰면 영어로 바꿔서 프롬프트에 넣어요. 영어로 쓰면 아래에 한글 뜻을 보여 줘요.</p>` : ''}
        <div class="acts"><button class="btn go" data-act="cp">프롬프트 복사</button><button class="btn" data-act="rs">기본값으로 되돌리기</button></div>
        <div class="acts mcp"><span>모델에 맞춰 복사</span><button class="btn" data-mcp="gpt">GPT용</button><button class="btn" data-mcp="nano">나노바나나용</button><button class="btn" data-mcp="mj">미드저니용</button></div>
        <div class="acts"><button class="btn" data-act="withimg" title="① 대표 사진 복사 → ② 참고 문장 + 프롬프트 복사">📎 사진과 함께 쓰기</button><button class="btn" data-act="rev" title="사진을 보고 프롬프트를 써 달라는 문장을 복사하고 Gemini를 열어요">🔍 사진에서 프롬프트 뽑기</button></div>
        <p class="note"><b>사진과 함께 쓰기</b>: 한 번 누르면 사진이 복사되고 ChatGPT가 열려요. ChatGPT에 Ctrl+V로 사진을 붙인 뒤, 버튼을 한 번 더 누르면 프롬프트가 복사돼요. <b>사진에서 프롬프트 뽑기</b>: 문장을 복사하고 Gemini를 열어요. 원하는 사진을 Gemini에 올리고 문장을 붙여 넣으세요.</p>
        ${aiLinks()}
        <p class="note">${esc((B.MODELS.find((m) => m.k === p.model) || B.MODELS[0]).note)}</p></div>
      ${sim.length ? `<div class="box"><h3>비슷한 스타일</h3><div class="sim">${sim.map((y) => `<a href="#/p/${encodeURIComponent(y.id)}">${thumb(y)}<span>${esc(y.title)}</span></a>`).join('')}</div></div>` : ''}
    </div></div>`;
    let t = null, tk = null;
    const live = (el) => el && document.contains(el);
    const updKo = () => { clearTimeout(tk); tk = setTimeout(async () => {
      const box = $('#pKo'); if (!live(box)) return;
      const txt = plain(p.prompt, p.vals), ko = TR.hasKo(txt);
      if (!ko && p.promptKo && !Object.keys(p.vals || {}).length) { $('#pKoT').textContent = '한글 프롬프트'; box.textContent = plain(p.promptKo); return; }
      $('#pKoT').textContent = ko ? '영어 번역' : '한국어 번역';
      try { const r = await TR.tr(txt, ko ? 'ko' : 'en', ko ? 'en' : 'ko'); if (live(box)) box.textContent = r; } catch (err) { if (live(box)) box.textContent = err.message; }
    }, 400); };
    const hint = async (k) => {
      const h = document.querySelector(`[data-h="${CSS.escape(k)}"]`); if (!h) return;
      const s0 = sl.find((x) => x.k === k), raw = (p.valsIn || {})[k] ?? p.vals[k] ?? '';
      try {
        if (raw && TR.hasKo(raw)) { if (live(h)) h.textContent = '→ 영어로 넣음: ' + (p.vals[k] || '번역 중…'); }
        else { const src = raw || (s0 && s0.v) || ''; if (!src) { h.textContent = ''; return; } const r = await TR.tr(src, 'en', 'ko'); if (live(h)) h.textContent = (raw ? '뜻: ' : '기본값 뜻: ') + r; }
      } catch (_) { if (live(h)) h.textContent = ''; }
    };
    sl.forEach((x) => hint(x.k)); updKo();
    $$('[data-slot]').forEach((i) => { let ti = null; i.oninput = () => {
      const k = i.dataset.slot, v = i.value.trim(); p.valsIn = p.valsIn || {};
      i.classList.toggle('hot', !!v);
      if (!v) { delete p.vals[k]; delete p.valsIn[k]; } else { p.valsIn[k] = v; if (!TR.hasKo(v)) p.vals[k] = v; }
      $('#pOut').innerHTML = hi(p.prompt, p.vals); clearTimeout(t); t = setTimeout(() => touch(p), 800);
      clearTimeout(ti); ti = setTimeout(async () => {
        if (v && TR.hasKo(v)) {
          const h = document.querySelector(`[data-h="${CSS.escape(k)}"]`); if (h) h.textContent = '→ 영어로 바꾸는 중…';
          try { const en = TR.low(await TR.tr(v, 'ko', 'en')); if (p.valsIn[k] !== v) return; p.vals[k] = en; touch(p); if (live($('#pOut'))) $('#pOut').innerHTML = hi(p.prompt, p.vals); } catch (_) { p.vals[k] = v; }
        }
        hint(k); updKo();
      }, 600);
    }; });
    $('[data-act=cp]').onclick = () => copy(plain(p.prompt, p.vals));
    $$('[data-mcp]').forEach((b) => { b.onclick = () => copy(forModel(plain(p.prompt, p.vals), b.dataset.mcp), b.textContent + ' 프롬프트를 복사했어요'); });
    const wb = $('[data-act=withimg]'); let step = 0;
    wb.onclick = () => {
      const src = (p.refs || [])[0] || (p.images || [])[0];
      if (step === 0 && src) {
        copyImg(src).then(() => toast('① 사진을 복사했어요. ChatGPT에 Ctrl+V 하고 버튼을 한 번 더 누르세요'))
          .catch(() => toast('사진 복사가 안 되는 브라우저예요. 사진을 ChatGPT로 끌어다 놓으세요'));
        window.open(GPT, 'pw-chatgpt'); step = 1; wb.textContent = '② 프롬프트 복사하기'; wb.classList.add('go'); return;
      }
      copy(((p.refs || []).length ? FACE_TXT : REF_TXT) + '\n\n' + plain(p.prompt, p.vals)); step = 0; wb.textContent = '📎 사진과 함께 쓰기'; wb.classList.remove('go');
    };
    $('[data-act=rev]').onclick = () => { copy(REV_TXT); window.open(GEM, 'pw-gemini'); };
    $('[data-act=rs]').onclick = () => { p.vals = {}; p.valsIn = {}; touch(p); detail(id); };
    dropZone($('#resZone'), (f) => addResultImage(p, f));
    dropZone($('#refZone'), (f) => shrink(f, 900, (u) => { p.refs = (p.refs || []).concat(u).slice(0, 3); touch(p); toast('참고 사진을 넣었어요'); detail(p.id); }));
    $$('[data-delref]').forEach((b) => b.onclick = () => { p.refs.splice(+b.dataset.delref, 1); touch(p); detail(p.id); });
    const mainEl = $('#main');
    mainEl.ondragover = (e) => { if (route().name === 'p') { e.preventDefault(); mainEl.classList.add('dropping'); } };
    mainEl.ondragleave = (e) => { if (e.target === mainEl) mainEl.classList.remove('dropping'); };
    mainEl.ondrop = async (e) => { if (route().name !== 'p') return; e.preventDefault(); mainEl.classList.remove('dropping'); const f = await dropImage(e.dataTransfer); if (f) addResultImage(p, f); };
    $$('[data-delimg]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); if (!confirm('이 결과 이미지를 지울까요?')) return; p.images.splice(+b.dataset.delimg, 1); touch(p); toast('결과 이미지를 지웠어요'); detail(id); });
    $$('[data-main]').forEach((b) => b.onclick = () => { const i = +b.dataset.main; const im = p.images.splice(i, 1)[0]; p.images.unshift(im); touch(p); detail(id); });
    $$('[data-restore]').forEach((b) => b.onclick = () => { const v = p.versions[+b.dataset.restore]; p.versions.push({ at: now(), prompt: p.prompt }); p.prompt = v.prompt; touch(p); toast('그 버전으로 되돌렸어요'); detail(id); });
    window.scrollTo(0, 0);
  }

  /* ---------- 편집 창 ---------- */
  const dlg = $('#dlg');
  function modal(title, html) { $('#dT').textContent = title; $('#dB').innerHTML = html; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
  const closeModal = () => (dlg.close ? dlg.close() : dlg.removeAttribute('open'));
  $('#dX').onclick = closeModal;
  function editor(p) {
    const isNew = !p; p = p || { title: '', category: cat !== '전체' ? cat : CATS[0], prompt: '', desc: '', model: 'gpt', tags: [], folder: route().name === 'folder' ? route().arg : '' };
    modal(isNew ? '새 프롬프트' : '프롬프트 편집', `<form class="form" id="fEd">
      <div class="two"><label>제목 (한글)<input class="inp" name="title" required value="${esc(p.title)}" placeholder="예: 베이지 미니멀 룩"></label>
        <label>제목 (영어)<input class="inp" name="en" value="${esc(p.en || '')}" placeholder="예: Beige Minimal Look"></label></div>
      <div class="two"><label>카테고리<input class="inp" name="category" list="catList" value="${esc(p.category)}"></label>
        <label>폴더 (선택)<input class="inp" name="folder" list="folList" value="${esc(p.folder)}" placeholder="예: 월넷 배경화면"></label></div>
      <datalist id="catList">${cats().map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <datalist id="folList">${folders().map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <label>쓰는 모델<select class="inp" name="model">${B.MODELS.map((m) => `<option value="${m.k}" ${m.k === p.model ? 'selected' : ''}>${m.ko}</option>`).join('')}</select></label>
      <label>영어 프롬프트 <small>AI에 넣는 프롬프트</small><textarea class="inp" name="prompt" required placeholder="바꿔 쓸 부분은 [[의상:beige knit]]처럼 적으면 입력칸이 생겨요">${esc(p.prompt)}</textarea></label>
      <label>한글 프롬프트 <small>어느 쪽에 써도 다른 쪽이 자동으로 바뀌어요</small><textarea class="inp" name="promptKo" placeholder="예: [[인물:20대 한국 여성]]이 카페 창가에 앉아 있는 따뜻한 사진">${esc(p.promptKo || '')}</textarea></label>
      <div class="two"><label>설명 (한글)<input class="inp" name="desc" value="${esc(p.desc)}"></label>
        <label>설명 (영어)<input class="inp" name="descEn" value="${esc(p.descEn || '')}"></label></div>
      <div class="two"><label>태그 (한글, 쉼표로 구분)<input class="inp" name="tags" value="${esc((p.tags || []).join(', '))}" placeholder="미니멀, 베이지"></label>
        <label>태그 (영어)<input class="inp" name="tagsEn" value="${esc((p.tagsEn || []).join(', '))}" placeholder="minimal, beige"></label></div>
      <p class="note" id="trSt">한글이나 영어 중 한쪽만 쓰면 나머지는 자동으로 번역돼요.</p>
      <div class="two">
        <div><div class="lab">참고 사진 <small>얼굴·스타일을 따라 할 사진</small></div><div class="dz" id="dzRef"><input type="file" accept="image/*" hidden><div class="dzin"></div></div></div>
        ${isNew ? '<div><div class="lab">결과 이미지 <small>만든 그림 (선택)</small></div><div class="dz" id="dzRes"><input type="file" accept="image/*" hidden><div class="dzin"></div></div></div>' : ''}</div>
      <div class="acts"><button type="button" class="btn" id="aiFill">✨ 참고 사진으로 프롬프트 채우기</button></div>
      <p class="note" id="aiMsg">사진을 끌어다 놓거나 칸을 눌러 고르세요. ${GAI.hasKey() ? '✨ 버튼을 누르면 Gemini가 사진을 보고 프롬프트를 채워요.' : '✨ 자동 채우기는 설정에서 Gemini API 키를 넣으면 쓸 수 있어요.'}</p>
      <button class="btn go">저장</button></form>`);
    let refs = (p.refs || []).slice(), resImg = '';
    const paintDz = () => {
      $('#dzRef .dzin').innerHTML = refs.length ? refs.map((u, i) => `<span class="dzimg"><img src="${esc(u)}" alt=""><button type="button" class="x" data-rmref="${i}" aria-label="빼기">×</button></span>`).join('') + (refs.length < 3 ? '<span class="dzplus">＋</span>' : '') : '<span class="dzhint">여기로 끌어다 놓기<br>또는 눌러서 선택</span>';
      if ($('#dzRes')) $('#dzRes .dzin').innerHTML = resImg ? `<span class="dzimg"><img src="${esc(resImg)}" alt=""><button type="button" class="x" data-rmres="1" aria-label="빼기">×</button></span>` : '<span class="dzhint">여기로 끌어다 놓기<br>또는 눌러서 선택</span>';
      $$('[data-rmref]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); refs.splice(+b.dataset.rmref, 1); paintDz(); });
      $$('[data-rmres]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); resImg = ''; paintDz(); });
    };
    $$('#fEd .dz').forEach((z) => z.addEventListener('click', (e) => { if (!e.target.closest('.x') && e.target.tagName !== 'INPUT') z.querySelector('input').click(); }));
    dropZone($('#dzRef'), async (f) => { refs = refs.concat(await shrinkP(f)).slice(0, 3); paintDz(); });
    dropZone($('#dzRes'), async (f) => { resImg = await shrinkP(f); paintDz(); });
    paintDz();
    $('#aiFill').onclick = async () => {
      const src = refs[0] || resImg; const msg = $('#aiMsg'), fm = $('#fEd');
      if (!src) { msg.textContent = '먼저 참고 사진을 넣어 주세요.'; return; }
      if (!GAI.hasKey()) { msg.innerHTML = 'Gemini API 키가 필요해요. <a href="#/settings">설정</a>에서 넣어 주세요.'; return; }
      msg.textContent = 'Gemini가 사진을 보고 있어요… (10초쯤 걸려요)'; $('#aiFill').disabled = true;
      try {
        const o = await GAI.extract(src, cats());
        fm.prompt.value = o.prompt; if (o.ko) fm.promptKo.value = o.ko; if (!fm.title.value.trim()) fm.title.value = o.title; if (o.en && !fm.en.value.trim()) fm.en.value = o.en;
        if (!fm.desc.value.trim()) fm.desc.value = o.desc; if (!fm.tags.value.trim()) fm.tags.value = o.tags.join(', ');
        if (o.category && cats().includes(o.category) && isNew) fm.category.value = o.category;
        msg.textContent = '채웠어요. 한국어 뜻: ' + o.ko;
      } catch (err) { msg.textContent = err.message; }
      $('#aiFill').disabled = false;
    };
    /* 영어 칸 ↔ 한글 칸 자동 번역 */
    const F = $('#fEd'), st = (t) => { const e = $('#trSt'); if (e) e.textContent = t; };
    const tagTr = async (v, f, t) => (await TR.tr(v.split(/[,，、]/).map((x) => x.trim()).filter(Boolean).join(', '), f, t)).split(/[,，、]/).map((x) => x.trim()).filter(Boolean).join(', ');
    const lineTr = (v, f, t) => TR.tr(v, f, t);
    let pending = 0;
    const pair = (en, ko, fn) => {
      let tm = null;
      const go = (src, dst, from, to, wait) => { clearTimeout(tm); tm = setTimeout(async () => {
        const v = src.value.trim(); if (!v) { dst.value = ''; return; }
        pending++; st('번역하는 중…');
        try { const r = await fn(v, from, to); if (src.value.trim() === v && document.contains(dst)) dst.value = r; } catch (err) { st(err.message); }
        pending--; if (!pending) st('한글이나 영어 중 한쪽만 쓰면 나머지는 자동으로 번역돼요.');
      }, wait); };
      en.addEventListener('input', () => go(en, ko, TR.hasKo(plain(en.value)) ? 'ko' : 'en', 'ko', 700));
      ko.addEventListener('input', () => go(ko, en, 'ko', 'en', 700));
      if (en.value.trim() && !ko.value.trim()) go(en, ko, 'en', 'ko', 0);
      else if (ko.value.trim() && !en.value.trim()) go(ko, en, 'ko', 'en', 0);
    };
    pair(F.prompt, F.promptKo, (v, f, t) => TR.trPrompt(v, f, t));
    pair(F.en, F.title, lineTr);
    pair(F.descEn, F.desc, lineTr);
    pair(F.tagsEn, F.tags, tagTr);
    $('#fEd').onsubmit = async (e) => {
      e.preventDefault(); const fd = new FormData(e.target);
      let pr = fd.get('prompt'), prKo = '';
      if (TR.hasKo(plain(pr))) { try { prKo = pr; pr = await TR.trPrompt(pr, 'ko', 'en'); } catch (_) { toast('번역을 못 해서 한글 그대로 저장했어요'); pr = prKo; prKo = ''; } }
      fd.set('prompt', pr);
      const list = (x) => String(x || '').split(',').map((s) => s.trim()).filter(Boolean);
      const v = { title: fd.get('title').trim(), en: String(fd.get('en') || '').trim(), category: fd.get('category').trim() || CATS[0], folder: fd.get('folder').trim(), model: fd.get('model'), prompt: fd.get('prompt'), desc: fd.get('desc').trim(), tags: list(fd.get('tags')),
        promptKo: String(fd.get('promptKo') || '').trim() || prKo, descEn: String(fd.get('descEn') || '').trim(), tagsEn: list(fd.get('tagsEn')) };
      v.refs = refs;
      if (isNew) {
        const n = addPrompt(Object.assign(v, { images: resImg ? [resImg] : [] })); closeModal(); toast('저장했어요'); location.hash = '#/p/' + n.id;
      } else {
        if (v.prompt !== p.prompt) { p.versions = (p.versions || []).concat({ at: now(), prompt: p.prompt }).slice(-20); }
        Object.assign(p, v); touch(p); closeModal(); toast('고쳤어요'); render();
      }
    };
  }

  /* ---------- 사진으로 프롬프트 뽑기 ---------- */
  const ex = { img: '', res: null, busy: false, err: '', step: 0 };
  async function exRun() {
    if (!ex.img || !GAI.hasKey()) return;
    ex.busy = true; ex.err = ''; ex.res = null; if (route().name === 'extract') extractPage();
    try { ex.res = await GAI.extract(ex.img, cats()); } catch (err) { ex.err = err.message; }
    ex.busy = false; if (route().name === 'extract') extractPage();
  }
  function extractPage() {
    const k = GAI.hasKey(), r = ex.res;
    $('#main').innerHTML = `<h1 class="bt">사진으로 프롬프트 뽑기</h1>
    <div class="detail exwrap"><div class="col">
      <div class="dz big-dz" id="exZone"><input type="file" accept="image/*" hidden>
        ${ex.img ? `<img src="${esc(ex.img)}" alt="고른 사진">` : '<span class="dzhint"><b>📷</b>따라 하고 싶은 사진을<br>여기로 끌어다 놓거나 눌러서 고르세요<small>Ctrl+V로 붙여 넣기도 돼요</small></span>'}</div>
      ${ex.img ? '<div class="acts"><button class="btn" data-act="exclear">다른 사진</button></div>' : ''}
    </div><div class="col">
      ${!k ? `<div class="box"><h3>자동으로 뽑으려면</h3><p>설정에서 <b>Gemini API 키</b>를 한 번 넣으면, 사진을 놓자마자 이 화면에서 바로 프롬프트가 나와요.</p>
          <div class="acts"><a class="btn go" href="#/settings">설정에서 키 넣기</a></div>
          <p class="note">키 없이 쓰기: 아래 버튼을 누르면 사진이 복사되고 Gemini가 열려요. Gemini에 Ctrl+V로 사진을 붙이고, 버튼을 한 번 더 눌러 문장을 붙여 넣으세요.</p>
          <div class="acts"><button class="btn ${ex.step ? 'go' : ''}" data-act="exmanual" ${ex.img ? '' : 'disabled'}>${ex.step ? '② 문장 복사하기' : '① 사진 복사하고 Gemini 열기'}</button></div></div>` : ''}
      ${ex.busy ? '<div class="box"><h3>Gemini가 사진을 보고 있어요…</h3><p class="note">10초쯤 걸려요.</p><div class="spin"></div></div>' : ''}
      ${ex.err ? `<div class="box"><p class="err">${esc(ex.err)}</p><div class="acts"><button class="btn" data-act="exagain">다시 해 보기</button></div></div>` : ''}
      ${r ? `<div class="box dh"><div class="note">${esc(r.category || '')}</div><h1>${esc(r.title)}</h1>${r.en ? `<div class="en">${esc(r.en)}</div>` : ''}
          <div class="tags">${r.tags.map((t) => `<span>#${esc(t)}</span>`).join('')}</div></div>
        <div class="box"><h3>뽑은 프롬프트 <small>주황색은 바꿔 쓸 수 있는 칸이에요</small></h3><div class="out">${hi(r.prompt, {})}</div>
          <details class="kowrap" open><summary>한국어 뜻</summary><div class="ko">${esc(r.ko)}</div></details>
          <p class="note">${esc(r.desc)}</p>
          <div class="acts"><button class="btn go" data-act="excopy">프롬프트 복사</button><button class="btn" data-act="exsave">내 프롬프트로 저장</button><button class="btn" data-act="exagain">다시 뽑기</button></div>
          ${aiLinks()}</div>` : ''}
      ${k && !ex.img && !ex.busy ? '<div class="box"><p>사진을 놓으면 Gemini가 바로 읽고 프롬프트를 써 줘요. 인물 사진이면 얼굴·헤어·의상·조명·렌즈까지, 풍경·제품도 그대로 다시 만들 수 있게 적어 줘요.</p></div>' : ''}
    </div></div>`;
    const z = $('#exZone');
    z.addEventListener('click', (e) => { if (e.target.tagName !== 'INPUT') z.querySelector('input').click(); });
    dropZone(z, async (f) => { ex.img = await shrinkP(f, 1280); ex.res = null; ex.err = ''; ex.step = 0; extractPage(); exRun(); });
  }

  /* ---------- 조립기 ---------- */
  let BS = S.state.prefs.builder || B.preset(B.blankB(), '인스타 감성');
  const myOpts = () => { const m = S.state.prefs.myOpts || { items: [], dels: {} }; return m.items.filter((c) => !m.dels[c.id]); };
  B.setCustom(myOpts());
  const moreOpen = new Set();
  const saveB = () => { S.state.prefs.builder = BS; S.save(); };
  function builder() {
    const secs = [...new Set(B.VARS.map((g) => g.sec))];
    const grp = (g) => {
      if (!B.on(BS, g.k)) return '';
      const sel = [].concat(BS.sel[g.k] ?? []);
      const hidden = g.base - g.show, open = moreOpen.has(g.k) || sel.some((i) => i >= g.show && i < g.base);
      const chip = (o, i) => `<button class="chip ${sel.includes(i) ? 'on' : ''} ${o[3] ? 'mine' : ''}" data-v="${g.k}" data-i="${i}" aria-pressed="${sel.includes(i)}" data-tip="${esc((o[2] ? o[2] + '\n' : '') + '→ ' + o[1].replace('{p}', 'their'))}">${esc(o[0])}</button>`;
      const list = g.opts.map((o, i) => (i < g.show || i >= g.base || open ? chip(o, i) : '')).join('');
      return `<div class="vg"><div class="vh"><span>${g.ko}</span><span class="vbtn"><button class="dice" data-none="${g.k}" aria-label="${g.ko} 선택 안 함">선택 안 함</button><button class="dice" data-rnd="${g.k}" aria-label="${g.ko} 무작위">무작위</button></span></div><div class="chips">${list}${hidden > 0 ? `<button class="chip more" data-more="${g.k}">${open ? '접기' : `더 보기 +${hidden}`}</button>` : ''}${g.k === 'gender' ? '' : `<button class="chip add" data-myopt="${g.k}">＋ 내 옵션</button>`}</div></div>`;
    };
    const free = (id, l, ph, v) => `<div class="vg"><label class="vh" for="${id}"><span>${l}</span></label><input class="inp hot" id="${id}" placeholder="${ph}" value="${esc(v)}"></div>`;
    const n = B.VARS.reduce((s, g) => s + g.opts.length, 0);
    $('#main').innerHTML = `<div><h1 class="bt">프롬프트 조립기</h1><p class="note">변수 ${B.VARS.length}개, 옵션 ${n}개 중에서 고르면 모델에 맞는 프롬프트가 완성돼요. 안 고른 항목은 빠져요. 옵션에 마우스를 올리거나(폰은 길게 누르기) 뜻과 실제 영어 문구를 볼 수 있어요.</p></div>
      <div class="tabs">${Object.keys(B.PRESETS).map((p) => `<button class="tab ${BS.preset === p ? 'on' : ''}" data-pre="${esc(p)}">${esc(p)}</button>`).join('')}</div>
      <div class="bwrap"><div class="bopts">
        <div class="vg"><div class="vh"><span>무엇을 찍나요?</span></div><div class="chips"><button class="chip ${BS.subj === 'person' ? 'on' : ''}" data-subj="person">인물</button><button class="chip ${BS.subj === 'product' ? 'on' : ''}" data-subj="product">제품</button><button class="chip ${BS.subj === 'animal' ? 'on' : ''}" data-subj="animal">동물</button></div></div>
        ${secs.map((s) => {
          const gs = B.VARS.filter((g) => g.sec === s && B.on(BS, g.k));
          const extra = s === '의상' && BS.subj === 'person' ? free('fOut', '의상 (직접 입력)', '예: 노란 니트 가디건과 연청 와이드 데님', BS.outfit) : s === '제품' && BS.subj === 'product' ? free('fProd', '제품 (직접 입력)', '예: 핑크빛 유리 세럼 병', BS.product) : '';
          if (!gs.length && !extra) return '';
          const sum = gs.map((g) => B.lab(BS, g.k).join('·')).filter(Boolean).join(' / ') || '선택 안 함';
          return `<details class="sec2" ${s === '기본' || s === '인물' || s === '의상' ? 'open' : ''}><summary>${s}<i>${esc(sum)}</i></summary>${extra}${gs.map(grp).join('')}</details>`;
        }).join('')}
        ${free('fExtra', '추가 디테일 (직접 입력)', '예: 옷 색은 정확하게, 작은 귀걸이', BS.extra)}
      </div>
      <aside class="bres"><div class="vh"><span>어디에 쓸까요?</span></div>
        <div class="chips">${B.MODELS.map((m) => `<button class="chip ${BS.model === m.k ? 'on' : ''}" data-model="${m.k}">${m.ko}</button>`).join('')}</div>
        ${BS.model === 'video' ? `<div class="chips">${B.MOTIONS.map((m, i) => `<button class="chip ${(BS.motion || 0) === i ? 'on' : ''}" data-motion="${i}">${m[0]}</button>`).join('')}</div>` : ''}
        <div class="out" id="bOut"></div><p class="note" id="bLen"></p>
        <details class="kowrap" ${matchMedia('(max-width:760px)').matches ? '' : 'open'}><summary>한글 번역 <small>뜻 확인용, 복사되는 건 위 영어 프롬프트예요</small></summary><div class="ko" id="bKo"></div></details>
        <div class="acts"><button class="btn go" data-act="bcp">복사하기</button><button class="btn" data-act="ball">전체 무작위</button></div>
        ${aiLinks()}
        <div class="acts"><button class="btn" data-act="bsave">내 프롬프트로 저장</button><button class="btn" data-act="breset">프리셋으로 되돌리기</button></div>
        <p class="note">${esc((B.MODELS.find((m) => m.k === BS.model) || B.MODELS[0]).note)} 주황색은 직접 입력한 부분이에요.</p></aside></div>`;
    const out = () => { $('#bOut').innerHTML = B.assemble(BS, true, esc); $('#bKo').innerHTML = B.assembleKo(BS, true, esc); const t = B.assemble(BS, false); $('#bLen').textContent = `${t.split(/\s+/).length}단어 · ${t.length}자`; };
    const bind = (id, key) => { const e = document.getElementById(id); if (e) e.oninput = () => { BS[key] = e.value.trim(); out(); clearTimeout(e._t); e._t = setTimeout(saveB, 800); }; };
    bind('fOut', 'outfit'); bind('fProd', 'product'); bind('fExtra', 'extra');
    out();
  }
  /* 내 옵션 추가·삭제: prefs.myOpts에 저장돼 드라이브로도 맞춰져요. */
  function myOptDialog(k) {
    const g = B.VK[k], mine = myOpts().filter((c) => c.k === k);
    modal(`내 옵션: ${g.ko.replace(/ \(.*\)/, '')}`, `<form id="moF" class="form">
      <label>한글 이름<input class="inp" name="ko" required maxlength="20" placeholder="예: 레트로 단발"></label>
      <label>영어 문구 (프롬프트에 들어갈 말)<input class="inp" name="en" required maxlength="200" placeholder="${esc(g.opts[0] ? g.opts[0][1].replace('{p}', 'her') : '')}"></label>
      <p class="note">위 칸 예시는 이 항목의 첫 옵션 문구예요. 같은 모양으로 적으면 문장이 자연스럽게 이어져요. 한글로 적어도 나노바나나는 알아들어요.</p>
      <button class="btn go" type="submit">추가</button></form>
      ${mine.length ? `<h4 class="mt">추가한 옵션</h4><ul class="molist">${mine.map((c) => `<li><b>${esc(c.ko)}</b><span>${esc(c.en)}</span><button type="button" class="btn sm" data-model-del="${esc(c.id)}">삭제</button></li>`).join('')}</ul>` : ''}`);
    $('#moF').onsubmit = (e) => {
      e.preventDefault(); const f = new FormData(e.target);
      const m = S.state.prefs.myOpts || (S.state.prefs.myOpts = { items: [], dels: {} });
      m.items.push({ id: 'o' + Date.now().toString(36), k, ko: String(f.get('ko')).trim(), en: String(f.get('en')).trim(), at: new Date().toISOString() });
      S.state.prefs.myOptsAt = new Date().toISOString();
      B.setCustom(myOpts()); S.save(); closeModal(); toast('옵션을 추가했어요'); builder();
    };
    $('#dB').querySelectorAll('[data-model-del]').forEach((b) => { b.onclick = () => {
      const m = S.state.prefs.myOpts; m.dels[b.dataset.modelDel] = new Date().toISOString(); S.state.prefs.myOptsAt = new Date().toISOString();
      BS.sel[k] = g.multi ? [] : null; B.setCustom(myOpts()); saveB(); closeModal(); toast('옵션을 지웠어요'); builder();
    }; });
  }
  /* 옵션 설명: PC는 마우스 올리기, 폰은 길게 누르기 */
  const tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip);
  let tipHold = null, tipEat = false, tipAt = 0;
  const showTip = (el) => { tip.textContent = el.dataset.tip; tip.classList.add('show'); const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)), yy = r.top - h - 8; if (yy < 8) yy = r.bottom + 8; tip.style.left = x + 'px'; tip.style.top = yy + 'px'; tipAt = Date.now(); };
  const hideTip = () => tip.classList.remove('show');
  document.addEventListener('pointerover', (e) => { const c = e.target.closest && e.target.closest('[data-tip]'); if (c && e.pointerType === 'mouse') showTip(c); });
  document.addEventListener('pointerout', (e) => { if (e.pointerType === 'mouse' && e.target.closest && e.target.closest('[data-tip]')) hideTip(); });
  document.addEventListener('pointerdown', (e) => { hideTip(); tipEat = false; const c = e.target.closest && e.target.closest('[data-tip]'); if (!c || e.pointerType === 'mouse') return; clearTimeout(tipHold); tipHold = setTimeout(() => { tipEat = true; showTip(c); }, 450); });
  ['pointerup', 'pointercancel', 'scroll'].forEach((ev) => document.addEventListener(ev, () => { clearTimeout(tipHold); if (tipEat && ev !== 'scroll') setTimeout(() => { tipEat = false; }, 500); }, true));
  document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(tipHold); });
  document.addEventListener('contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-tip]')) e.preventDefault(); });
  document.addEventListener('click', (e) => { if (tipEat) { tipEat = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  window.addEventListener('scroll', () => { if (Date.now() - tipAt > 400) hideTip(); }, { passive: true });
  function builderClick(t) {
    const y = scrollY;
    if (t.dataset.v) { const g = B.VK[t.dataset.v], i = +t.dataset.i; if (g.multi) { const a = [].concat(BS.sel[g.k] ?? []); const j = a.indexOf(i); if (j >= 0) a.splice(j, 1); else { if (a.length >= g.multi) { toast(`${g.ko.replace(/ \(.*\)/, '')}은 ${g.multi}개까지 고를 수 있어요`); return; } a.push(i); } BS.sel[g.k] = a; } else BS.sel[g.k] = BS.sel[g.k] === i ? null : i; }
    else if (t.dataset.rnd) B.random(BS, B.VK[t.dataset.rnd]);
    else if (t.dataset.none) { const g = B.VK[t.dataset.none]; BS.sel[g.k] = g.multi ? [] : null; }
    else if (t.dataset.more) { const k = t.dataset.more; if (moreOpen.has(k)) moreOpen.delete(k); else moreOpen.add(k); builder(); window.scrollTo(0, y); return; }
    else if (t.dataset.myopt) { myOptDialog(t.dataset.myopt); return; }
    else if (t.dataset.pre) BS = B.preset(BS, t.dataset.pre);
    else if (t.dataset.subj) BS.subj = t.dataset.subj;
    else if (t.dataset.model) BS.model = t.dataset.model;
    else if (t.dataset.motion) BS.motion = +t.dataset.motion;
    else if (t.dataset.act === 'bcp') { copy(B.assemble(BS, false)); return; }
    else if (t.dataset.act === 'ball') { B.VARS.forEach((g) => { if (B.on(BS, g.k)) B.random(BS, g); }); toast('모든 항목을 무작위로 골랐어요'); }
    else if (t.dataset.act === 'breset') BS = B.preset(BS, BS.preset || '인스타 감성');
    else if (t.dataset.act === 'bsave') {
      let p = B.assemble(BS, false);
      if (BS.outfit) p = p.replace(BS.outfit, `[[의상:${BS.outfit}]]`);
      if (BS.product) p = p.replace(BS.product, `[[제품:${BS.product}]]`);
      const catName = { '프로필 사진': '프로필' }[BS.preset] || BS.preset || '인스타 감성';
      const n = addPrompt({ title: `${BS.preset || '조립기'} 응용`, category: catName, model: BS.model, prompt: p, desc: '조립기로 만든 프롬프트: ' + B.VARS.map((g) => B.lab(BS, g.k).join('·')).filter(Boolean).join(', '), tags: ['조립기'] });
      toast(`${n.id}로 저장했어요`); renderNav(); return;
    }
    saveB(); builder(); window.scrollTo(0, y);
  }
  function toBuilder(id) {
    const p = find(id); if (!p) return;
    const pre = { '쇼핑몰 착용컷': '쇼핑몰 착용컷', '제품 상세': '제품 상세', '프로필': '프로필 사진', '시네마': '시네마' }[p.category] || '인스타 감성';
    BS = B.preset(BS, pre); const sl = Object.fromEntries(slots(p.prompt).map((s) => [s.k, (p.vals || {})[s.k] || s.v]));
    if (sl['의상']) BS.outfit = sl['의상']; if (sl['제품']) BS.product = sl['제품']; BS.model = p.model === 'video' ? 'video' : BS.model;
    saveB(); location.hash = '#/builder'; toast('이 프롬프트의 용도로 조립기를 열었어요');
  }

  /* ---------- 설정 ---------- */
  function settings() {
    const conn = S.connected;
    $('#main').innerHTML = `<h1 class="bt">설정·백업</h1>
    <div class="setgrid">
      <section class="box"><h3>구글 드라이브 저장 <small>${esc(S.label())}${S.lastSyncAt ? ' · 마지막 ' + new Date(S.lastSyncAt).toLocaleString('ko-KR') : ''}</small></h3>
        <p>연결하면 PC, 노트북, 태블릿, 폰에서 같은 프롬프트를 볼 수 있어요. 드라이브에 「월넷 프롬프트 스튜디오」 폴더와 prompts.json 파일이 생겨요.</p>
        ${!/github\.io$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) ? `<p class="note">지금은 미리보기 화면이라 구글 로그인이 막혀 있어요. 드라이브 연결은 실제 주소에서 해 주세요.</p><div class="acts"><a class="btn go" href="https://duulnet-dev.github.io/prompt-studio/#/settings" target="_blank" rel="noopener">실제 주소로 열기</a></div>`
        : conn ? `<div class="acts"><button class="btn go" data-act="syncnow">지금 맞추기</button><button class="btn" data-act="disc">연결 끊기</button></div>`
        : `<label>구글 클라이언트 ID<input class="inp" id="cid" value="${esc(S.clientId)}" placeholder="1234-abcd.apps.googleusercontent.com"></label>
          <div class="acts"><button class="btn go" data-act="conn">드라이브 연결</button></div>
          <details class="help"><summary>클라이언트 ID 만드는 법 (처음 한 번)</summary><ol>
            <li>console.cloud.google.com 에서 프로젝트를 고르거나 만들어요. 기록장에 쓴 프로젝트를 써도 돼요.</li>
            <li>API 및 서비스 › 라이브러리 › "Google Drive API" 사용 설정.</li>
            <li>사용자 인증 정보 › 사용자 인증 정보 만들기 › OAuth 클라이언트 ID › 웹 애플리케이션.</li>
            <li>승인된 자바스크립트 원본에 이 앱 주소(예: https://duulnet-dev.github.io)를 넣고 만들기.</li>
            <li>나온 클라이언트 ID를 위 칸에 붙여 넣고 "드라이브 연결"을 눌러요.</li></ol></details>`}
        ${S.lastError ? `<p class="err">${esc(S.lastError)}</p>` : ''}</section>
      <section class="box"><h3>Gemini API 키 <small>${GAI.hasKey() ? '넣어 둠' : '없음'}</small></h3>
        <p>넣어 두면 "사진으로 프롬프트 뽑기"와 새 프롬프트의 ✨ 자동 채우기가 앱 안에서 바로 돼요. 키는 <b>이 기기에만</b> 저장되고 드라이브로는 올라가지 않아요.</p>
        <label>API 키<input class="inp" id="gk" type="password" autocomplete="off" value="${esc(GAI.key())}" placeholder="AIza…"></label>
        <label>모델 <small>(보통 그대로 두세요)</small><input class="inp" id="gm" value="${esc(GAI.model())}" placeholder="${GAI.DEF}"></label>
        <div class="acts"><button class="btn go" data-act="gksave">저장하고 확인</button>${GAI.hasKey() ? '<button class="btn" data-act="gkdel">키 지우기</button>' : ''}</div>
        <p class="note" id="gkMsg"></p>
        <details class="help"><summary>API 키 받는 법 (1분)</summary><ol>
          <li><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> 에 구글 계정으로 들어가요.</li>
          <li>"API 키 만들기(Create API key)"를 누르고 프로젝트를 골라요. 기록장에 쓴 프로젝트를 골라도 돼요.</li>
          <li>나온 키(AIza로 시작)를 복사해서 위 칸에 붙여 넣고 "저장하고 확인"을 눌러요.</li></ol>
          <p class="note">무료 사용량 안에서는 요금이 나오지 않아요. 결제를 연결한 프로젝트라면 쓴 만큼 요금이 나올 수 있어요(사진 한 장에 몇 원 수준).</p></details></section>
      <section class="box"><h3>백업 파일</h3><p>모든 프롬프트와 결과 이미지를 파일 하나로 내려받거나, 그 파일을 다시 불러와요. 드라이브 없이도 옮길 수 있어요.</p>
        <div class="acts"><button class="btn go" data-act="exp">백업 내려받기</button><label class="btn">백업 불러오기<input type="file" id="impJson" accept=".json,application/json" hidden></label></div></section>
      <section class="box"><h3>엑셀·CSV 불러오기</h3><p>첫 줄에 <b>제목, 카테고리, 프롬프트, 설명, 태그, 폴더</b> 열이 있는 파일을 올려 주세요. "프롬프트"나 "prompt"가 들어간 열은 찾아요.</p>
        <label class="file">.xlsx, .csv 파일 선택<input type="file" id="impCsv" accept=".xlsx,.xls,.csv"></label><div id="impRes" class="note"></div></section>
      <section class="box"><h3>화면</h3><div class="chips">${[['auto', '기기 설정 따라'], ['light', '밝게'], ['dark', '어둡게']].map(([k, l]) => `<button class="chip ${(S.state.prefs.theme || 'auto') === k ? 'on' : ''}" data-theme="${k}">${l}</button>`).join('')}</div>
        <p class="note">앱으로 설치: PC 크롬은 주소창 오른쪽 설치 버튼, 아이폰은 사파리 공유 › 홈 화면에 추가, 안드로이드는 크롬 메뉴 › 앱 설치.</p>
        <p class="note">월넷 프롬프트 스튜디오 v${APP_VERSION} (클로드판) · 프롬프트 ${all().length}개</p></section>
    </div>`;
    $('#impJson').onchange = (e) => { const f = e.target.files[0]; if (!f) return; f.text().then((t) => { try { const n = S.importJson(t); toast(`${n}개를 불러와 합쳤어요`); render(); } catch (err) { toast(err.message); } }); };
    $('#impCsv').onchange = (e) => importTable(e.target.files[0]);
  }
  async function loadXlsx() { if (window.XLSX) return; await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => no(new Error('엑셀 읽기 도구를 불러오지 못했어요. CSV로 저장해 올려 주세요.')); document.head.appendChild(s); }); }
  function csv(t) { const out = []; let row = [], cur = '', qt = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (qt) { if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') qt = false; else cur += c; } else if (c === '"') qt = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cur); out.push(row); row = []; cur = ''; } else cur += c; } if (cur || row.length) { row.push(cur); out.push(row); } return out; }
  async function importTable(f) {
    if (!f) return; const res = $('#impRes');
    try {
      let rows;
      if (/\.csv$/i.test(f.name)) rows = csv(await f.text());
      else { await loadXlsx(); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' }); }
      const h = (rows[0] || []).map((s) => String(s).toLowerCase()), col = (keys) => h.findIndex((c) => keys.some((k) => c.includes(k)));
      const ci = { t: col(['제목', '이름', 'title', 'name']), c: col(['카테고리', '분류', 'category']), p: col(['프롬프트', 'prompt']), d: col(['설명', 'desc', '메모']), g: col(['태그', 'tag']), f: col(['폴더', 'folder']) };
      if (ci.p < 0) { res.textContent = '프롬프트 열을 찾지 못했어요. 첫 줄에 "프롬프트" 열 이름을 넣어 주세요.'; return; }
      let n = 0;
      rows.slice(1).forEach((r) => { const p = String(r[ci.p] || '').trim(); if (!p) return; addPrompt({ title: ci.t >= 0 ? String(r[ci.t]) : p.slice(0, 18), category: ci.c >= 0 && r[ci.c] ? String(r[ci.c]) : CATS[0], prompt: p, desc: ci.d >= 0 ? String(r[ci.d]) : '', tags: ci.g >= 0 ? String(r[ci.g]).split(/[,#]/).map((s) => s.trim()).filter(Boolean) : [], folder: ci.f >= 0 ? String(r[ci.f]) : '' }); n++; });
      res.innerHTML = `<b>${n}개</b>를 불러왔어요. <a href="#/mine">내 프롬프트 보기</a>`; renderNav();
    } catch (err) { res.textContent = '파일을 읽지 못했어요: ' + err.message; }
  }
  function applyTheme() { const t = S.state.prefs.theme || 'auto'; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t; }

  /* ---------- 비교 ---------- */
  function showCmp() {
    if (!cmp.length) { toast('카드의 "비교"를 눌러 2~3개를 담아 보세요'); return; }
    modal(`스타일 비교 (${cmp.length}개)`, `<div class="cmp">${cmp.map((id) => { const p = find(id); return p ? `<div class="col"><div class="big">${thumb(p)}</div><h3>${esc(p.title)}</h3><div class="out">${hi(p.prompt, p.vals)}</div><div class="acts"><button class="btn go" data-copy="${esc(p.id)}">복사</button><button class="btn" data-cmp="${esc(p.id)}">빼기</button></div></div>` : ''; }).join('')}</div>`);
  }

  /* ---------- 클릭 처리 ---------- */
  document.addEventListener('click', async (e) => {
    const t = e.target.closest('button, [data-act]'); if (!t) return;
    const d = t.dataset;
    if (route().name === 'builder' && (d.v || d.rnd || d.none || d.more || d.myopt || d.pre || d.subj || d.model || d.motion || ['bcp', 'ball', 'breset', 'bsave'].includes(d.act))) return builderClick(t);
    if (d.fav) { const p = find(d.fav); p.favorite = !p.favorite; touch(p); toast(p.favorite ? '즐겨찾기에 담았어요' : '즐겨찾기에서 뺐어요'); render(); }
    else if (d.copy) { const p = find(d.copy); if (p) copy(plain(p.prompt, p.vals)); }
    else if (d.cmp) { const id = d.cmp; if (cmp.includes(id)) cmp = cmp.filter((c) => c !== id); else { if (cmp.length >= 3) { toast('비교는 3개까지 담을 수 있어요'); return; } cmp.push(id); } if (dlg.open) { cmp.length ? showCmp() : closeModal(); } render(); }
    else if (d.build) toBuilder(d.build);
    else if (d.cat) { cat = d.cat; render(); }
    else if (d.edit) editor(find(d.edit));
    else if (d.del) { const p = find(d.del); if (p && confirm(`"${p.title}"을(를) 지울까요?`)) { removePrompt(p.id); cmp = cmp.filter((c) => c !== p.id); toast('지웠어요'); location.hash = '#/all'; } }
    else if (d.theme) { S.state.prefs.theme = d.theme; S.save(); applyTheme(); settings(); }
    else if (d.act === 'new') editor(null);
    else if (d.act === 'gksave') { GAI.setKey($('#gk').value); GAI.setModel($('#gm').value === GAI.DEF ? '' : $('#gm').value); const m = $('#gkMsg'); if (!GAI.hasKey()) { m.textContent = '키를 지웠어요.'; return; } m.textContent = '확인하는 중…'; GAI.test().then(() => { m.textContent = '✓ 연결됐어요. 이제 사진으로 프롬프트를 뽑을 수 있어요.'; }).catch((err) => { m.textContent = err.message; }); }
    else if (d.act === 'gkdel') { GAI.setKey(''); settings(); toast('키를 지웠어요'); }
    else if (d.act === 'exclear') { ex.img = ''; ex.res = null; ex.err = ''; ex.step = 0; extractPage(); }
    else if (d.act === 'exagain') exRun();
    else if (d.act === 'excopy' && ex.res) copy(plain(ex.res.prompt, {}));
    else if (d.act === 'exmanual' && ex.img) {
      if (!ex.step) { copyImg(ex.img).then(() => toast('① 사진을 복사했어요. Gemini에 Ctrl+V 하세요')).catch(() => toast('사진 복사가 안 돼요. 사진을 Gemini로 끌어다 놓으세요')); window.open(GEM, 'pw-gemini'); ex.step = 1; }
      else { copy(REV_TXT); ex.step = 0; }
      extractPage();
    }
    else if (d.act === 'exsave' && ex.res) {
      const r = ex.res, n = addPrompt({ title: r.title, en: r.en, category: cats().includes(r.category) ? r.category : '내 사진', prompt: r.prompt, desc: r.desc, tags: r.tags, images: [ex.img], refs: [ex.img] });
      toast('내 프롬프트로 저장했어요'); ex.img = ''; ex.res = null; location.hash = '#/p/' + n.id;
    }
    else if (d.act === 'cmp') showCmp();
    else if (d.act === 'back') history.length > 1 ? history.back() : (location.hash = '#/all');
    else if (d.act === 'sync') { if (!S.connected) { location.hash = '#/settings'; return; } try { await S.syncNow(true); toast('드라이브와 맞췄어요'); } catch (err) { toast(err.message); } }
    else if (d.act === 'conn') { try { await S.connect($('#cid').value); toast('드라이브에 연결했어요'); } catch (err) { toast(err.message); } settings(); renderNav(); }
    else if (d.act === 'syncnow') { try { await S.syncNow(true); toast('드라이브와 맞췄어요'); } catch (err) { toast(err.message); } settings(); }
    else if (d.act === 'disc') { S.disconnect(); toast('연결을 끊었어요. 데이터는 이 기기에 남아 있어요.'); settings(); renderNav(); }
    else if (d.act === 'exp') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.exportJson()], { type: 'application/json' })); a.download = `월넷프롬프트스튜디오-백업-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href); }
  });

  /* ---------- 그리기 ---------- */
  function render() {
    const r = route(); renderNav();
    document.body.dataset.view = r.name;
    if (r.name === 'p') detail(r.arg);
    else if (r.name === 'builder') builder();
    else if (r.name === 'settings') settings();
    else if (r.name === 'extract') extractPage();
    else gallery(r);
  }
  /* 갤러리 화면에 사진을 끌어다 놓으면 "사진으로 프롬프트 뽑기"로 가요 */
  const DROPV = ['all', 'mine', 'fav', 'folder', 'extract'];
  document.addEventListener('dragover', (e) => { if (DROPV.includes(route().name) || (dlg && dlg.open)) e.preventDefault(); });
  document.addEventListener('drop', async (e) => {
    if (dlg && dlg.open) { e.preventDefault(); return; }
    if (!DROPV.includes(route().name)) return;
    e.preventDefault(); const f = await dropImage(e.dataTransfer); if (!f) return;
    ex.img = await shrinkP(f, 1280); ex.res = null; ex.err = ''; ex.step = 0;
    if (route().name === 'extract') extractPage(); else location.hash = '#/extract';
    exRun();
  });
  S.onChange((kind) => { if (kind === 'status') renderNav(); if (kind === 'data') { B.setCustom(myOpts()); render(); } if (kind === 'quota') toast('기기 저장 공간이 부족해요. 결과 이미지를 줄이거나 백업 후 정리해 주세요.'); });
  window.addEventListener('hashchange', () => { render(); });
  applyTheme(); render();
  S.syncNow(false);
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();

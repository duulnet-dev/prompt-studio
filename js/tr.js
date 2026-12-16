/* 자동 번역 (한국어 ↔ 영어). 구글 번역 무료 주소를 써요. API 키가 필요 없어요. */
(function () {
  const KEY = 'pw2-tr', MAX = 400;
  let cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) {}
  const save = () => { try { const k = Object.keys(cache); if (k.length > MAX) k.slice(0, k.length - MAX).forEach((x) => delete cache[x]); localStorage.setItem(KEY, JSON.stringify(cache)); } catch (_) {} };
  const hasKo = (s) => /[ㄱ-힝]/.test(s || '');
  const SLOT = /\[\[([^:\]]+)(?::([^\]]*))?\]\]/g;

  async function tr(text, from, to) {
    const t = String(text || '').trim(); if (!t) return '';
    from = from || (hasKo(t) ? 'ko' : 'en'); to = to || (from === 'ko' ? 'en' : 'ko');
    const ck = from + to + ':' + t; if (cache[ck]) return cache[ck];
    const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=' + from + '&tl=' + to + '&q=' + encodeURIComponent(t));
    if (!r.ok) throw new Error('번역을 못 했어요. 잠시 뒤 다시 해 보세요.');
    const j = await r.json();
    const out = (j[0] || []).map((x) => x[0]).join('').trim();
    cache[ck] = out; save(); return out;
  }
  /* [[칸:기본값]]은 칸 이름은 두고 기본값만 번역해요 */
  async function trSlotted(prompt, from, to) {
    const src = String(prompt || ''), jobs = []; let last = 0, m;
    SLOT.lastIndex = 0;
    while ((m = SLOT.exec(src))) {
      if (m.index > last) jobs.push({ t: src.slice(last, m.index) });
      jobs.push({ k: m[1], d: m[2] || '' }); last = SLOT.lastIndex;
    }
    if (last < src.length) jobs.push({ t: src.slice(last) });
    const out = await Promise.all(jobs.map(async (j) => {
      if (j.k != null) return j.d ? `[[${j.k}:${to === 'en' ? low(await tr(j.d, from, to)) : await tr(j.d, from, to)}]]` : `[[${j.k}]]`;
      const lead = /^\s*/.exec(j.t)[0], tail = /\s*$/.exec(j.t)[0], core = j.t.trim();
      if (!core || /^[\s,.;:!?()'"-]+$/.test(core)) return j.t;
      return lead + await tr(core, from, to) + tail;
    }));
    return out.join('');
  }
  /* 문장 중간에 들어갈 말은 첫 글자를 소문자로 */
  const low = (x) => (/^[A-Z](?:[a-z]|\s)/.test(x) && !/^I\s/.test(x) ? x[0].toLowerCase() + x.slice(1) : x);
  /* 문장 전체를 한 번에 번역해 자연스럽게 만들고, 칸 부분을 다시 찾아 [[칸:...]]으로 감싸요. 못 찾으면 조각별 번역으로 */
  async function trPrompt(prompt, from, to) {
    const src = String(prompt || ''); const sl = [...src.matchAll(SLOT)];
    if (!sl.length) return tr(src, from, to);
    const full = await tr(src.replace(SLOT, (m, k, d) => d || k), from, to);
    let out = full, ok = true;
    for (const m of sl) {
      if (!m[2]) { ok = false; break; }
      const d = low(await tr(m[2], from, to)); const i = out.toLowerCase().indexOf(d.toLowerCase());
      if (i < 0 || out.slice(0, i).includes('[[') && out.slice(0, i).lastIndexOf('[[') > out.slice(0, i).lastIndexOf(']]')) { ok = false; break; }
      out = out.slice(0, i) + `[[${m[1]}:${out.slice(i, i + d.length)}]]` + out.slice(i + d.length);
    }
    return ok ? out : trSlotted(src, from, to);
  }
  window.TR = { tr, trSlotted, trPrompt, hasKo, low };
})();

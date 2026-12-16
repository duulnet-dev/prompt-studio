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
  const low = (x) => (/^(A|An|The|Some)\s/.test(x) ? x[0].toLowerCase() + x.slice(1) : x);
  /* 문장 전체를 한 번에 번역해 자연스럽게 만들고, 칸 부분을 다시 찾아 [[칸:...]]으로 감싸요. 못 찾으면 조각별 번역으로 */
  async function trPrompt(prompt, from, to) {
    const src = String(prompt || ''); const sl = [...src.matchAll(SLOT)];
    if (!sl.length) return tr(src, from, to);
    /* 칸마다 HTML 표시(<b>, <i>…)를 씌워 번역하면 번역기가 표시를 그대로 둬요. 그걸로 칸 위치를 다시 찾아요 */
    const TAGS = ['b', 'i', 'u', 's', 'em', 'strong', 'small', 'sub', 'sup', 'q'];
    if (sl.length <= TAGS.length && sl.every((m) => m[2])) {
      let n = 0; const keys = [];
      const marked = src.replace(SLOT, (m, k, d) => { const t = TAGS[n++]; keys.push([t, k]); return `<${t}>${d}</${t}>`; });
      try {
        let out = await tr(marked, from, to), ok = true;
        for (const [t, k] of keys) {
          const re = new RegExp(`<\\s*${t}\\s*>([\\s\\S]*?)<\\s*/\\s*${t}\\s*>`, 'i');
          const m = re.exec(out); if (!m) { ok = false; break; }
          const inner = m[1].trim(); out = out.replace(m[0], `[[${k}:${to === 'en' ? low(inner) : inner}]]`);
        }
        if (ok && !/<\/?\w+>/.test(out) && !(to === 'en' && /\]\][A-Za-z]|[A-Za-z]\[\[/.test(out))) return out;
      } catch (_) {}
      /* 둘째 방법: 문장 전체를 번역한 뒤 칸 번역을 찾아 감싸기 */
      try {
        const full = await tr(src.replace(SLOT, (m, k, d) => d), from, to); let out = full, ok = true;
        for (const m of sl) {
          const d = to === 'en' ? low(await tr(m[2], from, to)) : await tr(m[2], from, to);
          const i = out.toLowerCase().indexOf(d.toLowerCase());
          if (i < 0) { ok = false; break; }
          out = out.slice(0, i) + `[[${m[1]}:${out.slice(i, i + d.length)}]]` + out.slice(i + d.length);
        }
        if (ok) return out;
      } catch (_) {}
    }
    return trSlotted(src, from, to);
  }
  window.TR = { tr, trSlotted, trPrompt, hasKo, low };
})();

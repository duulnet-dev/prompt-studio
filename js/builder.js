/* 프롬프트 조립기: 고른 블록으로 모델별 프롬프트를 만들어요. */
(function () {
  const { VARS, PRESETS, PERSON, PRODUCT } = window.SEED;
  const VK = Object.fromEntries(VARS.map((g) => [g.k, g]));

  // 모델별 출력 형식
  const MODELS = [
    { k: 'nano', ko: '나노바나나', note: 'Gemini에 붙여 넣으세요. 문장형이 가장 잘 맞아요.' },
    { k: 'mj', ko: '미드저니', note: '키워드형 + --ar 비율 + --no 제외 단어로 바꿔 드려요.' },
    { k: 'gpt', ko: 'GPT 이미지', note: 'ChatGPT에 붙여 넣으세요. 문장형으로 나와요.' },
    { k: 'video', ko: '영상(힉스필드)', note: '장면 설명 뒤에 카메라 움직임을 붙여 드려요.' },
  ];

  function blankB() { return { subj: 'person', sel: {}, outfit: '', product: '', extra: '', model: 'nano', motion: 0, preset: '' }; }
  function preset(B, name) {
    const p = PRESETS[name]; if (!p) return B;
    const nb = Object.assign(blankB(), { subj: p.subj, outfit: p.outfit || '', product: p.product || '', model: B.model || 'nano', preset: name });
    VARS.forEach((g) => {
      const v = p[g.k]; if (v == null) return;
      const idx = [].concat(v).map((l) => g.opts.findIndex((o) => o[0] === l)).filter((i) => i >= 0);
      nb.sel[g.k] = g.multi ? idx : idx[0];
    });
    return nb;
  }
  const on = (B, k) => !(B.subj === 'product' && PERSON.includes(k)) && !(B.subj === 'person' && PRODUCT.includes(k));
  function val(B, k) { const g = VK[k], s = B.sel[k]; if (!on(B, k) || s == null) return g.multi ? [] : ''; return g.multi ? [].concat(s).map((i) => g.opts[i][1]) : g.opts[s][1]; }
  function lab(B, k) { const g = VK[k], s = B.sel[k]; if (!on(B, k) || s == null) return []; return [].concat(s).map((i) => g.opts[i][0]); }
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

  const MOTIONS = [
    ['천천히 다가가기', 'Slow cinematic dolly-in toward the subject'],
    ['옆으로 따라가기', 'Smooth tracking shot moving alongside the subject'],
    ['고정 카메라', 'Static locked-off camera with subtle natural movement'],
    ['위로 올라가기', 'Gentle crane shot rising upward'],
    ['핸드헬드', 'Handheld camera with light natural shake'],
  ];

  // 문장 조각을 만들어요. mark=true면 직접 입력한 부분을 <em>으로 감싸요(화면 표시용).
  function parts(B, mark, esc) {
    const m = (t) => (t ? (mark ? '<em>' + esc(t) + '</em>' : t) : '');
    const gender = val(B, 'gender'), pro = gender === 'man' ? 'his' : gender === 'woman' ? 'her' : 'their';
    let subj;
    if (B.subj === 'product') { subj = `${m(B.product || 'a product')}${val(B, 'surface') ? ' ' + val(B, 'surface') : ''}`; }
    else {
      subj = ['a', val(B, 'look'), gender || 'person'].filter(Boolean).join(' ');
      const age = val(B, 'age'); if (age) subj += ' ' + age.replace('{p}', pro);
      if (val(B, 'body')) subj += ' ' + val(B, 'body');
      if (val(B, 'hair')) subj += ', with ' + val(B, 'hair');
      const ws = val(B, 'wear');
      if (B.outfit) subj += `, wearing ${m(B.outfit)}${ws ? ' in a ' + ws + ' style' : ''}`; else if (ws) subj += `, wearing a ${ws} outfit`;
      if (val(B, 'pose')) subj += ', ' + val(B, 'pose');
      if (val(B, 'face')) subj += (val(B, 'face').startsWith('a ') ? ' with ' : ', ') + val(B, 'face');
    }
    const place = val(B, 'place') ? (B.subj === 'person' ? `, in ${val(B, 'place')}` : `, set in ${val(B, 'place')}`) : '';
    const time = val(B, 'time') ? ' ' + val(B, 'time') : '';
    return {
      style: val(B, 'style') || 'A photograph', subj, place, time,
      comp: [[val(B, 'shot'), val(B, 'angle')].filter(Boolean).join(' '), val(B, 'frame')].filter(Boolean),
      cam: [val(B, 'lens'), val(B, 'light')].filter(Boolean),
      col: [val(B, 'color'), val(B, 'mood').length ? val(B, 'mood').join(' and ') + ' mood' : ''].filter(Boolean),
      det: [...val(B, 'real'), B.extra ? m(B.extra) : ''].filter(Boolean),
      avoid: val(B, 'avoid'), ratio: val(B, 'ratio'),
    };
  }
  function assemble(B, mark, esc) {
    esc = esc || ((s) => s);
    const p = parts(B, mark, esc);
    if (B.model === 'mj') {
      const kw = [p.style.replace(/^(A|An) /, ''), p.subj + p.place + p.time, ...p.comp, ...p.cam, ...p.col, ...p.det].filter(Boolean).join(', ');
      let t = kw;
      if (p.ratio) t += ' --ar ' + p.ratio;
      t += ' --style raw';
      if (p.avoid.length) t += ' --no ' + p.avoid.join(', ');
      return t;
    }
    const out = [`${p.style} of ${p.subj}${p.place}${p.time}.`];
    if (p.comp.length) out.push(cap(p.comp.join(', ')) + '.');
    if (p.cam.length) out.push(cap(p.cam.join(', ')) + '.');
    if (p.col.length) out.push(cap(p.col.join(', ')) + '.');
    if (p.det.length) out.push(cap(p.det.join(', ')) + '.');
    if (B.model === 'video') {
      out.push(MOTIONS[B.motion || 0][1] + ', 5 seconds, smooth realistic motion.');
      if (p.avoid.length) out.push('Avoid: ' + p.avoid.join(', ') + '.');
      if (p.ratio) out.push(`Aspect ratio ${p.ratio}.`);
      return out.join(' ');
    }
    if (p.avoid.length) out.push('Avoid: ' + p.avoid.join(', ') + '.');
    if (p.ratio) out.push(`Aspect ratio ${p.ratio}.`);
    return out.join(' ');
  }
  function random(B, g) {
    if (g.k === 'ratio' || g.k === 'avoid') return;
    const r = () => Math.floor(Math.random() * g.opts.length);
    if (g.multi) { const a = new Set(); const n = 1 + Math.floor(Math.random() * Math.min(2, g.multi)); while (a.size < n) a.add(r()); B.sel[g.k] = [...a]; }
    else B.sel[g.k] = r();
  }

  window.Builder = { VARS, VK, PRESETS, MODELS, MOTIONS, blankB, preset, on, lab, assemble, random };
})();

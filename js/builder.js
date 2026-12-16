/* 프롬프트 조립기: 고른 블록으로 모델별 프롬프트를 만들어요. */
(function () {
  const { VARS, PRESETS, PERSON, PRODUCT } = window.SEED;
  const ANIMAL = window.SEED.ANIMAL || [];
  const VK = Object.fromEntries(VARS.map((g) => [g.k, g]));
  VARS.forEach((g) => { g.base = g.opts.length; g.show = Math.min(g.show || g.base, g.base); });
  // 내 옵션: 기본 옵션 뒤에 붙여요. list = [{id, k, ko, en, at}]
  function setCustom(list) {
    VARS.forEach((g) => { g.opts.length = g.base; });
    (list || []).slice().sort((a, b) => (a.at || '').localeCompare(b.at || '')).forEach((c) => { const g = VK[c.k]; if (g) g.opts.push([c.ko, c.en, '내가 추가한 옵션', c.id]); });
  }

  // 모델별 출력 형식
  const MODELS = [
    { k: 'gpt', ko: 'GPT 이미지', note: 'ChatGPT에 붙여 넣으세요. 과장된 아름다움과 임팩트는 GPT가 가장 잘 살려요.' },
    { k: 'nano', ko: '나노바나나', note: 'Gemini에 붙여 넣으세요. 문장형이 가장 잘 맞아요.' },
    { k: 'mj', ko: '미드저니', note: '키워드형 + --ar 비율 + --no 제외 단어로 바꿔 드려요.' },
    { k: 'video', ko: '영상(힉스필드)', note: '장면 설명 뒤에 카메라 움직임을 붙여 드려요.' },
  ];

  function blankB() { return { subj: 'person', sel: {}, outfit: '', product: '', extra: '', model: 'gpt', motion: 0, preset: '' }; }
  function preset(B, name) {
    const p = PRESETS[name]; if (!p) return B;
    const nb = Object.assign(blankB(), { subj: p.subj, outfit: p.outfit || '', product: p.product || '', extra: p.extra || '', model: B.model || 'gpt', preset: name });
    VARS.forEach((g) => {
      const v = p[g.k]; if (v == null) return;
      const idx = [].concat(v).map((l) => g.opts.findIndex((o) => o[0] === l)).filter((i) => i >= 0);
      nb.sel[g.k] = g.multi ? idx : idx[0];
    });
    return nb;
  }
  const on = (B, k) => (B.subj === 'person' || !PERSON.includes(k)) && (B.subj === 'product' || !PRODUCT.includes(k)) && (B.subj === 'animal' || !ANIMAL.includes(k));
  function val(B, k) { const g = VK[k], s = B.sel[k]; if (!g || !on(B, k) || s == null) return g && g.multi ? [] : ''; const a = [].concat(s).filter((i) => g.opts[i]).map((i) => g.opts[i][1]); return g.multi ? a : (a[0] || ''); }
  function lab(B, k) { const g = VK[k], s = B.sel[k]; if (!g || !on(B, k) || s == null) return []; return [].concat(s).filter((i) => g.opts[i]).map((i) => g.opts[i][0]); }
  const L = (B, k) => lab(B, k).join('·');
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
    else if (B.subj === 'animal') {
      subj = val(B, 'species') || 'a cute pet';
      if (val(B, 'fur')) subj += ' ' + val(B, 'fur');
      if (val(B, 'acc')) subj += ', ' + val(B, 'acc');
      if (val(B, 'apose')) subj += ', ' + val(B, 'apose');
    }
    else {
      subj = ['a', val(B, 'visual'), val(B, 'look'), gender || 'person'].filter(Boolean).join(' ');
      const age = val(B, 'age'); if (age) subj += ' ' + age.replace('{p}', pro);
      if (val(B, 'body')) subj += ' ' + val(B, 'body');
      if (val(B, 'concept')) subj += ', ' + val(B, 'concept');
      if (val(B, 'hair')) subj += ', with ' + val(B, 'hair');
      const ws = val(B, 'wear');
      if (B.outfit) subj += `, wearing ${m(B.outfit)}${ws ? ' in a ' + ws + ' style' : ''}`; else if (ws) subj += `, wearing a ${ws} outfit`;
      if (val(B, 'pose')) subj += ', ' + val(B, 'pose');
      if (val(B, 'face')) subj += (val(B, 'face').startsWith('a ') ? ' with ' : ', ') + val(B, 'face');
      if (val(B, 'makeup')) subj += ', ' + val(B, 'makeup');
    }
    const place = val(B, 'place') ? (B.subj === 'product' ? `, set in ${val(B, 'place')}` : `, in ${val(B, 'place')}`) : '';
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
  // 한글 번역: 고른 옵션의 한글 이름으로 같은 순서의 문장을 만들어요. (뜻 확인용)
  function assembleKo(B, mark, esc) {
    esc = esc || ((s) => s);
    const m = (t) => (t ? (mark ? '<em>' + esc(t) + '</em>' : t) : '');
    const j = (a, sep) => a.filter(Boolean).join(sep || ', ');
    let subj;
    if (B.subj === 'product') subj = j([m(B.product) || '제품', L(B, 'surface') && L(B, 'surface') + ' 위']);
    else if (B.subj === 'animal') subj = j([j([L(B, 'fur') && L(B, 'fur') + ' 털의', L(B, 'species') || '반려동물'], ' '), L(B, 'acc') && L(B, 'acc') + ' 착용', L(B, 'apose')]);
    else {
      const wear = B.outfit ? `${m(B.outfit)}${L(B, 'wear') ? '(' + L(B, 'wear') + ' 스타일)' : ''} 차림` : L(B, 'wear') && L(B, 'wear') + ' 스타일 옷차림';
      subj = j([j([L(B, 'visual'), L(B, 'look'), L(B, 'gender') || '인물'], ' '), L(B, 'age'), L(B, 'body') && (/체형$|사이즈$|큰$|롱다리$/.test(L(B, 'body')) ? L(B, 'body') : L(B, 'body') + ' 체형'), L(B, 'concept') && L(B, 'concept') + ' 느낌', L(B, 'hair') && L(B, 'hair') + ' 머리', wear, L(B, 'pose'), L(B, 'face'), L(B, 'makeup')]);
    }
    const out = [`${L(B, 'style') || '사진'}: ${subj}.`];
    const place = j([L(B, 'place'), L(B, 'time')]); if (place) out.push(`장소: ${place}.`);
    const comp = j([L(B, 'shot'), L(B, 'angle'), L(B, 'frame')]); if (comp) out.push(`구도: ${comp}.`);
    const cam = j([L(B, 'lens'), L(B, 'light')]); if (cam) out.push(`카메라·조명: ${cam}.`);
    const col = j([L(B, 'color'), lab(B, 'mood').length ? lab(B, 'mood').join(', ') + ' 분위기' : '']); if (col) out.push(`색감: ${col}.`);
    const det = j([...lab(B, 'real'), B.extra ? m(B.extra) : '']); if (det) out.push(`디테일: ${det}.`);
    if (B.model === 'video') out.push(`카메라 움직임: ${MOTIONS[B.motion || 0][0]}, 5초, 자연스러운 움직임.`);
    if (lab(B, 'avoid').length) out.push(`빼 주세요: ${lab(B, 'avoid').join(', ')}.`);
    if (L(B, 'ratio')) out.push(`비율: ${L(B, 'ratio')}.`);
    if (B.model === 'mj') out.push('(미드저니 옵션: --ar 비율, --style raw 원본 스타일, --no 뺄 것)');
    return out.join('\n');
  }
  function random(B, g) {
    if (g.k === 'ratio' || g.k === 'avoid' || !g.opts.length) return;
    const r = () => Math.floor(Math.random() * g.opts.length);
    if (g.multi) { const a = new Set(); const n = 1 + Math.floor(Math.random() * Math.min(2, g.multi)); while (a.size < n) a.add(r()); B.sel[g.k] = [...a]; }
    else B.sel[g.k] = r();
  }

  window.Builder = { VARS, VK, PRESETS, MODELS, MOTIONS, blankB, preset, on, lab, assemble, assembleKo, random, setCustom };
})();

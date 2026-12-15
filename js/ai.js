/* Gemini API로 사진을 읽어 프롬프트를 만들어요.
   API 키는 이 기기(localStorage)에만 저장하고, 구글 드라이브로는 올리지 않아요. */
(function () {
  const KK = 'pw2-gemkey', MK = 'pw2-gemmodel', DEF = 'gemini-flash-latest';
  const get = (k) => { try { return localStorage.getItem(k) || ''; } catch (_) { return ''; } };
  const set = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (_) {} };

  const ASK = (cats) => `You are an expert prompt engineer for AI image generators (Gemini / Nano Banana, Midjourney, GPT image).
Look at the attached image and write a prompt that would recreate it as closely as possible.
Return ONLY JSON with these keys:
- "title": short Korean title (2-5 words)
- "en": short English title
- "prompt": one detailed English paragraph (90-150 words). Cover: medium and art style (photo, anime, 3D, illustration...), subject (age range, ethnicity look, face shape and features, hair, makeup, expression), outfit and accessories, pose and action, location and background details, time of day and weather, lighting direction/quality/color, camera angle, shot size, lens and depth of field, composition, color palette and grading, texture/film grain, and aspect ratio if obvious. Wrap the main editable phrases in double square brackets with a Korean label, exactly like [[인물:a young Korean woman in her 20s with long wavy dark hair]], [[의상:a cream knit cardigan]], [[장소:a sunny cafe window seat]]. Use at most 4 such slots. For products or landscapes use labels like [[제품:...]] or [[장소:...]].
- "ko": natural Korean translation of the prompt without the brackets
- "desc": one Korean sentence describing the style and where it is useful
- "tags": array of 3 short Korean tags
- "category": the best fit among: ${cats.join(', ')}`;

  async function call(parts, json) {
    const key = get(KK); if (!key) throw new Error('NOKEY');
    const model = get(MK) || DEF;
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: json ? { responseMimeType: 'application/json', temperature: 0.4 } : { temperature: 0 } }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      const m = (j.error && j.error.message) || res.statusText;
      if (res.status === 400 && /API key/i.test(m)) throw new Error('API 키가 맞지 않아요. 설정에서 다시 넣어 주세요.');
      if (res.status === 403) throw new Error('이 API 키로는 Gemini를 쓸 수 없어요. AI Studio에서 새 키를 받아 주세요.');
      if (res.status === 404) throw new Error(`"${model}" 모델을 찾지 못했어요. 설정에서 모델 이름을 바꿔 주세요.`);
      if (res.status === 429) throw new Error('사용 한도에 걸렸어요. 잠시 뒤 다시 해 보세요.');
      throw new Error('Gemini 오류: ' + m);
    }
    const txt = ((((j.candidates || [])[0] || {}).content || {}).parts || []).map((p) => p.text || '').join('');
    if (!txt) throw new Error('Gemini가 답을 주지 않았어요. 다른 사진으로 해 보세요.');
    return txt;
  }
  const b64 = (dataUrl) => { const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl); return m ? { mime_type: m[1], data: m[2] } : null; };

  async function extract(dataUrl, cats) {
    const img = b64(dataUrl); if (!img) throw new Error('사진을 읽지 못했어요.');
    const t = await call([{ inline_data: img }, { text: ASK(cats || []) }], true);
    let o; try { o = JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch (_) { throw new Error('답을 읽지 못했어요. 한 번 더 눌러 보세요.'); }
    return { title: String(o.title || '사진에서 뽑은 프롬프트'), en: String(o.en || ''), prompt: String(o.prompt || ''), ko: String(o.ko || ''), desc: String(o.desc || ''), tags: Array.isArray(o.tags) ? o.tags.map(String).slice(0, 5) : [], category: String(o.category || '') };
  }
  async function test() { await call([{ text: 'Reply with the single word OK.' }], false); return true; }

  window.GAI = {
    DEF, hasKey: () => !!get(KK), key: () => get(KK), model: () => get(MK) || DEF,
    setKey: (v) => set(KK, String(v || '').trim()), setModel: (v) => set(MK, String(v || '').trim()),
    extract, test,
  };
})();

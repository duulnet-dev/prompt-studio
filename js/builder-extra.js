/* 조립기 v1.1 추가 재료: 옵션 추가, 콘셉트, 동물, 설명(마우스오버·길게 누르기).
   data.js의 원래 옵션 순서는 그대로 두고 뒤에만 붙여요. 저장된 선택(번호)이 바뀌지 않게 하려는 거예요.
   옵션 모양: [한글 이름, 영어 문구, 설명(선택)] */
(function () {
  const S = window.SEED, V = S.VARS, G = (k) => V.find((g) => g.k === k);

  // 1) 기존 항목: 처음 보이는 개수(show)는 원래 개수, 뒤에 붙인 건 "더 보기" 안에 들어가요.
  V.forEach((g) => { g.show = g.opts.length; });
  const add = (k, list) => { const g = G(k); g.opts.push(...list); };

  // 나이대: "50대 이상"을 "50대"로 바꾸고 60대, 70대 이상 추가 (항상 보이게)
  const age = G('age'); age.opts[5] = ['50대', 'in {p} 50s'];
  add('age', [['60대', 'in {p} 60s'], ['70대 이상', 'in {p} 70s, with graceful natural aging']]); age.show = age.opts.length;

  add('body', [
    ['글래머러스', 'with a glamorous curvy figure', '굴곡 있는 몸매. 과하게 쓰면 AI가 거부할 수 있어요.'],
    ['모델 체형', 'with a tall slender model figure', '키 크고 늘씬한 패션모델 비율'],
    ['롱다리', 'with long legs', '다리가 길어 보이는 비율'],
    ['아담한', 'with a petite frame', '작고 아담한 체구'],
    ['근육질', 'with a muscular build', '운동으로 다져진 근육형 (남성에 잘 맞아요)'],
    ['통통한', 'with a soft rounded build', '부드럽고 통통한 체형'],
  ]);
  add('hair', [
    ['허쉬컷', 'a layered hush cut', '층을 많이 낸 가벼운 중단발'],
    ['레이어드 컷', 'long layered hair with face-framing layers', '얼굴선을 감싸는 긴 층머리'],
    ['히메컷', 'a hime cut with straight side locks', '옆머리를 일자로 자른 공주 스타일'],
    ['웨이브 단발', 'a wavy bob', '굵은 웨이브를 넣은 단발'],
    ['반묶음', 'half-up half-down hair', '윗머리만 묶고 아래는 풀어 둔 스타일'],
    ['양갈래', 'twin pigtails', '양쪽으로 묶은 머리'],
    ['땋은 머리', 'a loose side braid', '한쪽으로 느슨하게 땋은 머리'],
    ['히피펌', 'voluminous hippie perm curls', '잔잔하고 풍성한 곱슬 펌'],
    ['애쉬 브라운 염색', 'ash brown dyed hair', '회갈색 염색 (다른 헤어와 같이 쓰려면 직접 입력에 적어요)'],
    ['남성 장발', 'shoulder-length men\'s hair', '어깨까지 오는 남성 긴 머리'],
    ['남성 리젠트', 'a slicked-back regent haircut', '앞머리를 올려 넘긴 클래식 남성 머리'],
    ['버즈컷', 'a buzz cut', '아주 짧게 민 머리'],
  ]);
  add('face', [
    ['수줍은 미소', 'a shy gentle smile', '살짝 부끄러운 듯한 미소'],
    ['윙크', 'winking playfully', '한쪽 눈 찡긋'],
    ['장난스러운', 'a playful mischievous expression', '개구쟁이 같은 표정'],
    ['놀란 표정', 'a surprised expression with wide eyes', '눈을 크게 뜬 놀람'],
    ['눈 감은 평온', 'eyes closed with a peaceful expression', '눈을 감고 편안한 얼굴'],
    ['진지한', 'a serious focused expression', '집중한 진지한 얼굴'],
    ['우수에 찬', 'a melancholic wistful gaze', '쓸쓸하고 그리운 눈빛'],
    ['입 벌려 웃음', 'an open-mouthed candid laugh', '자연스럽게 크게 웃는 순간'],
    ['볼 부풀리기', 'puffing cheeks cutely', '볼에 바람 넣은 귀여운 표정'],
  ]);
  add('wear', [
    ['비즈니스 정장', 'sharp business suit', '격식 있는 정장 차림'],
    ['모던 한복', 'modern hanbok-inspired', '현대적으로 바꾼 한복 느낌'],
    ['원피스', 'elegant one-piece dress', '단정한 원피스 차림'],
    ['트렌치코트 룩', 'trench coat layered', '트렌치코트를 걸친 가을 룩'],
    ['가죽 재킷 룩', 'leather jacket', '라이더 재킷 중심의 시크한 룩'],
    ['니트웨어', 'cozy knitwear', '포근한 니트 중심'],
    ['데님 온 데님', 'denim-on-denim', '청재킷 + 청바지'],
    ['프레피', 'preppy', '셔츠, 니트 베스트, 플리츠 같은 단정한 학생풍'],
    ['보헤미안', 'bohemian', '자연스럽고 여유로운 히피풍'],
    ['테크웨어', 'techwear', '기능성 소재, 블랙 위주의 도시형 아웃도어'],
    ['홈웨어', 'comfortable loungewear', '집에서 입는 편한 옷'],
    ['웨딩', 'bridal wedding', '웨딩드레스나 예복'],
  ]);
  add('pose', [
    ['점프', 'jumping in mid-air', '공중에 뜬 순간'],
    ['뛰는 중', 'running with natural motion', '달리는 동작'],
    ['팔짱', 'standing with arms crossed', '팔짱 끼고 서기'],
    ['턱 괴기', 'resting chin on one hand', '한 손으로 턱 괴기'],
    ['누워 있기', 'lying down relaxed', '편하게 누운 자세'],
    ['꽃 들기', 'holding a small bouquet of flowers', '작은 꽃다발 들기'],
    ['책 읽기', 'reading a book', '책 읽는 모습'],
    ['휴대폰 보기', 'looking down at a smartphone', '휴대폰 보는 자연스러운 순간'],
    ['자전거 타기', 'riding a bicycle', '자전거 타는 모습'],
    ['춤추기', 'dancing freely', '자유롭게 춤추는 동작'],
    ['손 흔들기', 'waving at the camera', '카메라에 손 흔들기'],
    ['손하트', 'making a finger heart gesture', '손가락 하트'],
    ['브이', 'making a peace sign', '브이 포즈'],
    ['우산 쓰기', 'holding a transparent umbrella', '투명 우산 쓰기'],
  ]);
  add('place', [
    ['한옥 마을', 'a traditional hanok village street', '기와집 골목'],
    ['벚꽃길', 'a street lined with cherry blossoms', '봄 벚꽃 터널'],
    ['단풍길', 'a path covered in autumn maple leaves', '가을 단풍'],
    ['해바라기밭', 'a sunflower field', '여름 해바라기밭'],
    ['제주 돌담', 'a Jeju island stone wall with tangerine trees', '제주 돌담과 귤나무'],
    ['야시장', 'a busy night market with warm lights', '노점 불빛 가득한 시장'],
    ['서점', 'a cozy independent bookstore', '책장 가득한 작은 서점'],
    ['도서관', 'a quiet library with tall bookshelves', '높은 책장의 조용한 도서관'],
    ['기차 안', 'inside a train by the window', '창가 좌석의 기차 안'],
    ['공항', 'a bright airport terminal', '공항 터미널'],
    ['놀이공원', 'an amusement park with a carousel', '회전목마가 있는 놀이공원'],
    ['수영장 옆', 'beside a sunlit outdoor pool', '햇살 비치는 수영장 옆'],
    ['성수동 공장 카페', 'an industrial brick warehouse cafe', '붉은 벽돌의 공장형 카페'],
    ['레코드숍', 'a vintage record shop', 'LP가 가득한 빈티지 가게'],
    ['눈 덮인 거리', 'a snow-covered street', '눈 쌓인 거리'],
    ['사막', 'golden desert dunes', '모래 언덕'],
  ]);
  add('mood', [
    ['평화로운', 'peaceful', '잔잔하고 평화로운'],
    ['쓸쓸한', 'lonely and melancholic', '외롭고 쓸쓸한'],
    ['신비로운', 'mysterious', '비밀스럽고 신비한'],
    ['강렬한', 'bold and intense', '대비가 강하고 힘 있는'],
    ['귀여운', 'cute and playful', '귀엽고 발랄한'],
    ['청순한', 'innocent and pure', '맑고 깨끗한'],
    ['우아한', 'elegant', '품위 있는'],
    ['키치한', 'kitschy and quirky', '촌스러운 듯 개성 있는'],
    ['노스탤직', 'nostalgic', '그리운 옛날 느낌'],
    ['시네마틱 긴장감', 'cinematic and suspenseful', '영화 속 한 장면 같은 긴장감'],
  ]);
  add('real', [['털 질감', 'soft detailed fur texture', '동물 털의 결 (동물 사진에)']]);

  // 2) 새 항목: 콘셉트 (인물)
  const ci = V.findIndex((g) => g.k === 'body') + 1;
  V.splice(ci, 0, { k: 'concept', ko: '콘셉트', sec: '인물', multi: false, show: 8, opts: [
    ['K팝 아이돌', 'with the polished, stage-ready styling of a K-pop idol', '무대 화보 같은 세련된 아이돌 스타일 (실존 인물 이름은 넣지 마세요)'],
    ['배우 화보', 'with the refined look of an actor in a magazine pictorial', '잡지 화보 속 배우 느낌'],
    ['인플루언서', 'with the effortless style of a lifestyle influencer', '자연스러운 SNS 인플루언서 느낌'],
    ['패션모델', 'with the poised presence of a runway model', '런웨이 모델의 자세와 분위기'],
    ['대학생', 'looking like a university student', '캠퍼스의 대학생'],
    ['직장인', 'looking like a young office worker', '출근길 직장인'],
    ['운동선수', 'looking like an athlete', '운동선수 느낌'],
    ['뮤지션', 'looking like an indie musician', '인디 뮤지션 감성'],
    ['셰프', 'dressed as a chef', '셰프 복장'],
    ['스트리머', 'looking like a cheerful content creator', '밝은 크리에이터 느낌'],
  ] });

  // 3) 동물 항목
  const ai = V.findIndex((g) => g.k === 'concept') + 1;
  V.splice(ai, 0,
    { k: 'species', ko: '동물 종류', sec: '동물', multi: false, show: 12, opts: [
      ['말티즈', 'a Maltese dog'], ['푸들', 'a toy poodle'], ['포메라니안', 'a fluffy Pomeranian'], ['비숑', 'a Bichon Frise'],
      ['골든 리트리버', 'a golden retriever'], ['웰시코기', 'a Welsh corgi'], ['시바견', 'a Shiba Inu'], ['진돗개', 'a Korean Jindo dog'],
      ['코리안 숏헤어', 'a Korean shorthair cat'], ['러시안 블루', 'a Russian Blue cat'], ['스코티시 폴드', 'a Scottish Fold cat'], ['브리티시 숏헤어', 'a British Shorthair cat'],
      ['페르시안', 'a Persian cat'], ['랙돌', 'a Ragdoll cat'], ['치즈 태비', 'an orange tabby cat'], ['턱시도 고양이', 'a black and white tuxedo cat'],
      ['토끼', 'a lop-eared rabbit'], ['햄스터', 'a hamster'], ['앵무새', 'a small parrot'], ['고슴도치', 'a hedgehog'],
    ] },
    { k: 'fur', ko: '털색', sec: '동물', multi: false, show: 8, opts: [
      ['흰색', 'with pure white fur'], ['크림', 'with cream-colored fur'], ['갈색', 'with brown fur'], ['검정', 'with black fur'],
      ['회색', 'with grey fur'], ['삼색', 'with calico fur'], ['얼룩', 'with spotted fur'], ['황금색', 'with golden fur'],
    ] },
    { k: 'apose', ko: '동작', sec: '동물', multi: false, show: 10, opts: [
      ['얌전히 앉기', 'sitting politely'], ['엎드리기', 'lying down with paws forward'], ['뛰어오기', 'running toward the camera'],
      ['하품', 'yawning'], ['고개 갸웃', 'tilting its head curiously'], ['잠자기', 'sleeping curled up'], ['장난감 물기', 'holding a toy in its mouth'],
      ['창밖 보기', 'looking out of a window'], ['품에 안기기', 'held in someone\'s arms, faces not shown', '사람 얼굴은 안 나오게 해요'], ['기지개', 'stretching lazily'],
      ['혀 내밀기', 'with its tongue sticking out'], ['간식 기다리기', 'waiting eagerly for a treat'],
    ] },
    { k: 'acc', ko: '소품', sec: '동물', multi: false, show: 8, opts: [
      ['리본', 'wearing a small ribbon bow'], ['스카프', 'wearing a tiny neck scarf'], ['니트 옷', 'wearing a cozy knit sweater'], ['하네스', 'wearing a harness'],
      ['모자', 'wearing a tiny hat'], ['꽃 화관', 'wearing a flower crown'], ['안경', 'wearing tiny round glasses'], ['산타 옷', 'wearing a little Santa outfit'],
    ] });

  // 4-1) 비주얼, 메이크업 (v1.2)
  V.splice(V.findIndex((g) => g.k === 'look') + 1, 0, { k: 'visual', ko: '비주얼', sec: '인물', multi: false, show: 6, opts: [
    ['자연스러운 일반인', 'natural everyday-looking', '꾸미지 않은 평범한 실제 사람 느낌'],
    ['매력적인', 'attractive', '호감 가는 예쁜/잘생긴 얼굴'],
    ['연예인급 미모', 'strikingly beautiful, celebrity-level', '연예인처럼 눈에 띄는 외모'],
    ['모델급', 'stunning model-like', '화보 모델 같은 이목구비와 분위기'],
    ['청순 미모', 'fresh-faced and delicately beautiful', '맑고 깨끗한 청순한 얼굴'],
    ['개성 있는', 'distinctive and characterful', '특징이 뚜렷한 개성 있는 얼굴'],
  ] });
  V.splice(V.findIndex((g) => g.k === 'face') + 1, 0, { k: 'makeup', ko: '메이크업', sec: '인물', multi: false, show: 8, opts: [
    ['노메이크업', 'wearing no makeup with bare natural skin', '화장기 없는 맨얼굴'],
    ['내추럴', 'with soft natural makeup', '티 안 나는 자연스러운 화장'],
    ['화보 메이크업', 'with flawless editorial makeup', '잡지 화보처럼 완성도 높은 화장'],
    ['글로우 피부', 'with dewy glowing skin', '촉촉하게 빛나는 물광 피부'],
    ['코랄 메이크업', 'with fresh coral-toned makeup', '화사한 코랄 톤'],
    ['스모키', 'with smoky eye makeup', '눈매를 어둡게 강조'],
    ['레드 립', 'with a classic red lip', '선명한 빨간 립'],
    ['아이돌 메이크업', 'with K-pop idol stage makeup and subtle glitter eyes', '무대용 반짝이는 아이돌 화장'],
  ] });
  S.PERSON.push('visual', 'makeup');
  S.PERSON.push('concept');
  S.ANIMAL = ['species', 'fur', 'apose', 'acc'];
  S.PRESETS['화보 미녀'] = { subj: 'person', style: '패션 화보', gender: '여성', age: '20대 후반', look: '한국인', visual: '연예인급 미모', body: '모델 체형', concept: '배우 화보',
    hair: '긴 웨이브', face: '자연스러운 미소', makeup: '화보 메이크업', wear: '페미닌', pose: '머리 넘기기', place: '호텔 로비', shot: '미디엄샷', angle: '눈높이', frame: '중앙 대칭',
    lens: '85mm 인물', light: '소프트박스 스튜디오', color: '베이지 모노톤', mood: ['고급스러운', '우아한'], real: ['선명한 디테일'], avoid: ['CGI 느낌', '어색한 손'], ratio: '4:5 인스타 피드',
    outfit: '아이보리 실크 블라우스와 블랙 와이드 슬랙스' };
  // 핀터레스트·배경화면에서 손이 가는 이미지: 세로 9:16, 내려다보는 아찔한 구도, 인물 크게, 디테일 빽빽하게
  S.PRESETS['핀터레스트 클릭형'] = { subj: 'person', style: '패션 화보', gender: '여성', age: '20대 초반', look: '한국인', visual: '연예인급 미모', body: '모델 체형', concept: '배우 화보',
    hair: '긴 웨이브', face: '자연스러운 미소', makeup: '화보 메이크업', pose: '머리 넘기기', shot: '전신샷', angle: '하이앵글',
    lens: '24mm 광각', color: '비비드', real: ['선명한 디테일'], avoid: ['글자', '로고·워터마크'], ratio: '9:16 스토리·릴스',
    outfit: '바람에 날리는 흰 시폰 원피스',
    extra: 'standing on a glass skywalk high above a breathtaking city or canyon, dramatic vertigo-inducing top-down perspective, subject large and dominant in the frame, dense intricate background detail, glowing golden-hour light, idealized stunning beauty, thumb-stopping Pinterest wallpaper' };
  S.PRESETS['반려동물'] = { subj: 'animal', style: '사실적인 사진', species: '말티즈', fur: '흰색', apose: '고개 갸웃', acc: '리본', place: '아파트 실내',
    shot: '바스트샷', angle: '눈높이', lens: '85mm 인물', light: '창가 자연광', color: '파스텔', mood: ['따뜻하고 편안한'], real: ['털 질감'], ratio: '4:5 인스타 피드' };

  // 4) 설명: 이름만 봐서는 모르는 옵션에 붙여요. (그 밖의 옵션은 영어 문구만 보여 줘요)
  const D = {
    style: { '사실적인 사진': '진짜 사진처럼 보이게', '패션 화보': '잡지 화보처럼 연출된 사진', '이커머스 카탈로그': '쇼핑몰 상품 사진처럼 깔끔하게', '영화 스틸컷': '영화 한 장면을 멈춘 느낌', '필름 사진': '필름 카메라 특유의 색과 입자', '스마트폰 스냅': '폰으로 막 찍은 듯한 자연스러움', '광고 사진': '광고처럼 매끈하게 다듬은 사진', '다큐멘터리 사진': '연출 없이 순간을 포착한 느낌' },
    shot: { '익스트림 클로즈업': '눈, 입술처럼 한 부분만 크게', '얼굴 클로즈업': '얼굴이 화면을 채움', '바스트샷': '가슴 위로', '미디엄샷': '허리 위로', '니샷': '무릎 위로', '전신샷': '머리부터 발끝까지', '와이드샷': '주변 풍경까지 넓게' },
    angle: { '로우앵글': '아래에서 올려 찍어 당당하고 길어 보여요', '하이앵글': '위에서 내려 찍어 귀엽고 작아 보여요', '탑뷰': '바로 위에서 수직으로', '더치앵글': '화면을 살짝 기울여 긴장감', '오버숄더': '다른 사람 어깨 너머로', '웜즈아이': '바닥에서 올려다보는 극단적 앵글' },
    frame: { '삼분할': '화면을 3등분한 선 위에 인물을 둬요', '중앙 대칭': '가운데 놓고 좌우 균형', '여백 많이': '글자 넣을 빈 공간 확보', '프레임 속 프레임': '문이나 창문 틀 안에 인물', '전경 흐림': '앞쪽에 흐린 물체를 둬 깊이감' },
    lens: { '24mm 광각': '넓게 담기, 가까우면 왜곡', '35mm 스냅': '눈으로 보는 것과 비슷한 스냅 화각', '50mm 표준': '왜곡 적은 표준 렌즈', '85mm 인물': '배경이 크림처럼 흐려지는 인물 렌즈', '135mm 망원': '배경이 압축돼 가까워 보여요', '100mm 매크로': '아주 가까이, 작은 디테일', '중형 포맷': '고급 화보용 큰 센서 느낌', '아나모픽': '영화 같은 가로 플레어와 타원 보케', '틸트시프트': '실제 풍경이 미니어처처럼', '어안': '둥글게 휘는 초광각' },
    light: { '창가 자연광': '창문으로 들어오는 부드러운 빛', '흐린 날 확산광': '그림자 없는 부드러운 빛', '골든아워 역광': '해질녘 뒤에서 비추는 금빛, 머리카락이 빛나요', '정오 햇빛': '그림자가 진한 강한 햇빛', '소프트박스 스튜디오': '스튜디오의 고른 조명', '림라이트': '윤곽선만 밝게 빛나 배경과 분리', '렘브란트': '한쪽 뺨에 삼각형 빛이 생기는 고전 인물 조명', '직광 플래시': '카메라 플래시를 정면으로 터뜨린 Y2K 느낌', '따뜻한 램프': '주황빛 실내 조명', '블라인드 그림자': '블라인드 사이 빛이 줄무늬로', '실루엣': '뒤에서 강하게 비춰 검은 윤곽만' },
    color: { '코닥 포트라 400': '따뜻하고 부드러운 피부톤의 필름', '후지 필름': '초록빛이 고운 필름', '시네스틸 800T': '밤 조명 주변이 붉게 번지는 필름', '흑백 필름': '입자감 있는 흑백', '틸 앤 오렌지': '청록 그림자 + 주황 피부, 영화 색보정', '파스텔': '연하고 부드러운 색', '뮤트 어스톤': '채도 낮은 흙, 베이지 계열', '비비드': '쨍하고 진한 색', '바랜 빈티지': '빛바랜 옛날 사진 색', '베이지 모노톤': '베이지 한 가지 톤으로 통일' },
    real: { '피부결': '모공까지 보이는 자연스러운 피부', '원단 질감': '옷감의 짜임과 구김', '필름 그레인': '필름 사진의 고운 입자', '살짝 흔들림': '움직임이 느껴지는 약한 흐림', '렌즈 플레어': '빛이 렌즈에 반사된 번짐', '선명한 디테일': '아주 또렷하게' },
    avoid: { '에어브러시 피부': '플라스틱처럼 매끈한 보정 피부를 막아요', 'HDR 과보정': '과하게 쨍한 보정을 막아요', 'CGI 느낌': '3D 그래픽 같은 광택을 막아요', '스톡 사진 포즈': '어색한 스톡 사진 포즈를 막아요', '어색한 손': '손가락 이상하게 나오는 것을 막아요' },
    surface: { '트래버틴 석재': '구멍 무늬가 있는 베이지 대리석 블록', '거울 아크릴': '반사되는 유광 받침' },
    ratio: { '4:5 인스타 피드': '인스타 피드에 가장 크게 보이는 세로 비율', '9:16 스토리·릴스': '폰 전체 화면 세로', '3:4 상세페이지': '쇼핑몰 상세페이지용' },
    time: { '골든아워': '해 지기 직전 금빛 시간', '블루아워': '해 진 직후 푸른 시간' },
  };
  V.forEach((g) => { const d = D[g.k]; if (d) g.opts.forEach((o) => { if (d[o[0]] && !o[2]) o[2] = d[o[0]]; }); });
})();

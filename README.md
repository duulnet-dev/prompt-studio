# 월넷 프롬프트 스튜디오 v1 (Claude 버전)

PC·노트북·태블릿·폰에서 모두 쓰는 프롬프트 관리 웹앱(PWA)입니다.

## 실행
- 폴더에서 `python -m http.server 8765` 실행 후 http://localhost:8765 접속
- index.html을 더블클릭해도 열리지만, 설치(PWA)와 구글 드라이브 연동은 http(s) 주소에서만 됩니다.

## 배포 (GitHub Pages)
1. GitHub에 새 저장소를 만들고 이 폴더 전체를 올립니다.
2. Settings > Pages > Branch: main / root 선택.
3. 나온 주소(https://아이디.github.io/저장소/)로 접속, 폰에서는 "홈 화면에 추가".

## 구글 드라이브 연동
- 기록장(ict-notes)과 같은 클라이언트 ID가 기본으로 들어 있어요. https://duulnet-dev.github.io/prompt-studio/ 에서 "드라이브 연결"만 누르면 돼요.
1. Google Cloud Console에서 OAuth 클라이언트 ID(웹 애플리케이션) 생성
2. 승인된 자바스크립트 원본에 배포 주소(예: https://duulnet-dev.github.io) 추가
3. 앱 설정 화면에 클라이언트 ID 붙여넣고 "연결"
- 드라이브의 "월넷 프롬프트 스튜디오/prompts.json" 하나에 저장되고, 기기마다 최신 수정본이 이깁니다.

## 기능
- 갤러리(카테고리, 검색, 즐겨찾기, 비교 최대 3개, 복사)
- 상세(이미지 업로드, 대표 이미지, [[슬롯:기본값]] 입력, 버전 기록·복원)
- 조립기(나노바나나/미드저니/GPT/영상 모델별 출력, 저장)
- 설정(드라이브 연동, JSON 백업·복원, CSV/엑셀 가져오기, 테마)

## 파일 구조
- index.html, css/style.css
- js/data.js: 샘플 프롬프트·변수·프리셋
- js/storage.js: 저장 담당(로컬 + 구글 드라이브). 나중에 Supabase로 바꿀 때 이 파일만 교체
- js/builder-extra.js: 조립기 v1.1 추가 옵션, 콘셉트, 동물, 옵션 설명
- js/builder.js: 조립기 규칙 (영어 프롬프트 + 한글 번역)
- js/app.js: 화면과 동작
- sw.js, manifest.webmanifest, icons/: PWA 설치용
- img/: 샘플 이미지

## 버전
- v1.0.0 (2026-12-15) 첫 버전
- v1.0.1 (2026-12-15) 이름을 "월넷 프롬프트 스튜디오"로 정함, 폰 조립기 결과창 축소
- v1.1.0 (2026-12-15) 조립기: 선택 안 함, 옵션 설명(마우스오버/길게 누르기), 나이대 60·70대, 내 옵션 추가(드라이브 동기화), 옵션 약 140개 추가(더 보기), 콘셉트, 동물, 한글 번역 칸

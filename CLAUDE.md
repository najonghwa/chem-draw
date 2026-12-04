# 구조식 그리기 — 고칠 때

- 빌드 없음. `app/` 정적 파일만(vanilla JS, `<script>` 순서대로, 전역 `window.CD`). npm·모듈·프레임워크를 넣지 않는다.
- 화면 글은 한국어 명사형, 설명 문구는 최소(단추 title 에 짧게). 화면 글꼴 Pretendard, 구조식 그림 글꼴 Arial.
- 자료 `CD.Mol`: A 원자 · B 결합 · R 화살표 · T 글(Map, id 는 `nid` 하나로 이어 씀). 저장 형식 JSON v1(`toJSON` / `Mol.from`) — 바꿀 때 옛 파일도 열리게.
- 크기 기준: 결합 길이 `CD.BOND` = 40 · 반응 조건 글 18 · 글 도구 21.
- 아래 첨자 규칙(render.js `rich`): 글자·`)`·`]` 바로 뒤 숫자만. SVG 글 안 띄어쓰기는 NBSP 로(앞뒤 공백이 사라지지 않게).
- 서버: `sh run.sh [포트]`(app/ 만 내보냄) · `sh run.sh stop`.
- 고친 뒤: 서버를 켜고 `node tests/app.test.js`(실제 브라우저로 마우스·키보드 시험, playwright-core 필요 — 없으면 `npm i --no-save playwright-core && npx playwright-core install chromium`). 새 기능은 이 시험에 항목을 더한다. 그리고 직접 그려 본다(틀 넣기 · 결합 · 이름표 · 화살표 위/아래 글 · 손 도구 · Ctrl+Z · 그림 복사/PNG/SVG).

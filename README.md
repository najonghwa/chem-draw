# 구조식 그리기

precursor 구조식과 합성 반응식을 브라우저에서 그리는 도구. 설치·빌드 없음(HTML·JS 파일만).

## 켜기

내 PC: `app/index.html` 더블클릭 또는 `python serve.py` → http://127.0.0.1:8791

서버(사내 워크스페이스 등) — python3(3.7 이상)만 있으면 된다.

```sh
git clone https://github.com/najonghwa/chem-draw.git
cd chem-draw
sh run.sh            # 포트 8791 · 다른 포트: sh run.sh 8080
```

- 열기: 워크스페이스 포트 공유 주소, 또는 `http://<서버>:8791`
- 끄기: `sh run.sh stop`
- 새 판: `git pull` → `sh run.sh stop` → `sh run.sh` → 브라우저 새로고침(그림·틀은 브라우저에 있어 그대로). 2026-12-07 이전 판을 열어 본 브라우저는 처음 한 번만 Ctrl+Shift+R
- 2026-12-08 이전에 받은 사본은 처음 한 번만 `git fetch origin` → `git reset --hard origin/main`(커밋 기록을 다시 써서 `git pull` 이 안 됨 · 직접 고친 파일이 있으면 먼저 따로 복사)
- 그림 복사는 https·localhost 주소에서만 된다(브라우저 규칙). `http://<서버>:<포트>` 로 열면 복사 단추가 같은 그림을 PNG 로 내려받는다.

## 그리기

- 결합: 빈 곳 클릭·끌기 · 끝 원자 클릭 = 이어 그리기 · 결합 클릭 = 차수 바꾸기
- 원자: 두 번 클릭 = 이름(NMe2 · OtBu · Cp …) · 원자 위에서 글쇠 C N O S P F I H B, l = Cl, r = Br · + / − = 전하
- η 도구: 고리 가운데 ↔ 금속
- 선택: 끌어서 상자 · Ctrl+A · 끌어 옮기기 · 회전 손잡이 · 좌우/상하 뒤집기
- 화면: 손 도구로 끌기 = 이동(Space+끌기 · 휠 단추 끌기도) · 휠 = 확대·축소 · 맞춤

## 틀

- 기본 10종: CpHf(NMe2)3 · CpZr(NMe2)3 · TDMAH · TEMAH · TEMAZ · Hf(OtBu)4 · Zr(OtBu)4 · TDMAT · 3DMAS · TMA
- 틀 클릭 = 그림에 넣기
- **+ 저장**: 지금 그림을 틀로(고른 것이 있으면 그것만, 화살표·글도) — 이름 칸은 분자식으로 채워짐 · Enter 저장 · Esc 취소
- **편집**: 이름 고치기(Enter) · 바꾸기 = 그 틀을 지금 그림으로 · × → 빨간 지우기 = 지움 · 기본 틀도 지울 수 있고 **기본 틀 되살리기**로 다시
- 저장 위치: 각자의 브라우저 — 같은 주소로 들어와도 사람마다 따로(남의 틀은 안 보이고 내 틀도 남에게 안 보임). 기본 10종은 모두 같음. 같은 브라우저라도 주소(포트)가 바뀌면 따로.
- 다른 PC 로 옮기기: 그 그림을 .json 으로 저장(Ctrl+S) → 다른 PC 에서 열기 → + 저장

## 반응식

- 화살표 도구: 클릭 또는 끌기 = 화살표(15° 단위, Alt = 자유 각도)
- 화살표 클릭 = → ⇌ ⇒ 돌아가며 · 끝 끌기 = 늘이기
- 화살표 위/아래 클릭 = 시약 · 용매 · 조건(Enter 끝 · Shift+Enter 줄 바꿈 · Esc 취소) · 두 번 클릭 = 고치기
- 글 도구: +, 화합물 번호, 수율 같은 아무 글
- 화학식 숫자는 자동 아래 첨자(CH2Cl2 → CH₂Cl₂, THF-d8), 80 °C · 12 h · 1.0 eq 같은 숫자는 그대로
- 정보 칸: 조각마다 분자식·분자량

## 내보내기

- 그림 복사(흰 바탕 PNG, PPT·워드에 Ctrl+V) · PNG 384 dpi · SVG · MOL
- 고른 것이 있으면 그것만 내보낸다
- 저장 .json(Ctrl+S) · 브라우저에 자동 저장

## 단축키

Ctrl+Z / Ctrl+Y · Ctrl+A · Ctrl+C / X / V · Ctrl+S · Delete · Esc · Space+끌기 = 화면 이동 · 휠 = 확대·축소

## 파일

```
app/index.html        화면
app/css/app.css       모양
app/js/elements.js    원소 표 · 작용기 약어 · 이름 해석
app/js/model.js       분자 자료(원자·결합·화살표·글) · 기하 계산
app/js/render.js      그리기(SVG) · 아래 첨자 · 화살표
app/js/editor.js      편집기(화면·마우스·키보드·되돌리기)
app/js/tools.js       도구 동작
app/js/templates.js   기본 틀
app/js/library.js     틀 모음(저장 · 이름 · 바꾸기 · 지우기 · 되살리기)
app/js/io.js          Molfile · SMILES · SVG · PNG
app/js/app.js         도구 막대 · 정보 칸 · 파일
app/fonts/            Pretendard(화면 글꼴, OFL) — 인터넷 없어도 같은 모양
serve.py              서버(app/ 만 내보냄 — 그림·틀은 저장하지 않음)
run.sh                서버 켜기·끄기
tests/app.test.js     브라우저 시험 — 그리기·반응식·손 도구
tests/templates.test.js  브라우저 시험 — 틀 저장·편집·지우기·되살리기 · 사람마다 따로 · 다른 탭
tests/helpers.js      시험용 서버 · 결과 모으기
```

시험(playwright-core 필요 — 없으면 `npm i --no-save playwright-core && npx playwright-core install chromium`):

```sh
node tests/app.test.js
node tests/templates.test.js
```

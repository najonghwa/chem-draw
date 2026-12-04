# 구조식 그리기

precursor 구조식과 합성 반응식을 브라우저에서 그리는 도구. 설치·빌드 없음(HTML·JS 파일만).

## 켜기

내 PC: `app/index.html` 더블클릭.

서버(사내 워크스페이스 등) — python3 만 있으면 된다.

```sh
git clone https://github.com/najonghwa/chem-draw.git
cd chem-draw
sh run.sh            # 포트 8791 · 다른 포트: sh run.sh 8080
```

- 열기: 워크스페이스 포트 공유 주소, 또는 `http://<서버>:8791`
- 끄기: `sh run.sh stop`
- 새 판: `git pull` 뒤 브라우저 새로고침(서버는 그대로)
- 그림 복사는 https·localhost 주소에서만 된다(브라우저 규칙). `http://<서버>:<포트>` 로 열면 복사 단추가 같은 그림을 PNG 로 내려받는다.

## 그리기

- 결합: 빈 곳 클릭·끌기 · 끝 원자 클릭 = 이어 그리기 · 결합 클릭 = 차수 바꾸기
- 원자: 두 번 클릭 = 이름(NMe2 · OtBu · Cp …) · 원자 위에서 글쇠 C N O S P F I H B, l = Cl, r = Br · + / − = 전하
- 틀 10종: CpHf(NMe2)3 · CpZr(NMe2)3 · TDMAH · TEMAH · TEMAZ · Hf(OtBu)4 · Zr(OtBu)4 · TDMAT · 3DMAS · TMA
- η 도구: 고리 가운데 ↔ 금속
- 선택: 끌어서 상자 · Ctrl+A · 끌어 옮기기 · 회전 손잡이 · 좌우/상하 뒤집기
- 화면: 손 도구로 끌기 = 이동(Space+끌기 · 휠 단추 끌기도) · 휠 = 확대·축소 · 맞춤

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
app/js/templates.js   틀
app/js/io.js          Molfile · SMILES · SVG · PNG
app/js/app.js         도구 막대 · 정보 칸 · 파일
run.sh                서버 켜기·끄기(app/ 만 내보냄)
tests/app.test.js     브라우저 시험(playwright-core)
```

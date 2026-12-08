// 틀 시험: + 저장 · 다시 열어도 남음 · 넣기 · 이름 바꾸기 · 그림 바꾸기 · 지우기 · 기본 틀 되살리기 · 반응식 틀
//          · 사람(브라우저)마다 따로 · 같은 브라우저의 다른 탭 · 파일로 열 때
// node tests/templates.test.js   (serve.py 를 빈 포트로 따로 켜서 시험 — tests/helpers.js)
const H = require('./helpers');
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
  const srv = await H.startServer();
  const b = await H.launch();
  const { ok, report } = H.checker();
  const errs = [];
  const watch = (p, skip) => {
    p.on('pageerror', e => errs.push(String(e)));
    p.on('console', m => { if (m.type() === 'error' && !(skip && skip.test(m.text()))) errs.push(m.text()); });
  };
  const ready = p => p.waitForFunction(() => window.CD && CD.lib && document.querySelectorAll('#tpls [data-tpl]').length > 0);
  const chips = p => p.evaluate(() => [...document.querySelectorAll('#tpls [data-tpl]')].map(x => x.textContent));
  const count = p => p.evaluate(() => CD.lib.items.length);
  const toast = p => p.evaluate(() => document.getElementById('toast').textContent);
  const atoms = p => p.evaluate(() => CD.ed.mol.A.size);
  const store = p => p.evaluate(() => JSON.parse(localStorage.getItem('chemdraw.tpls') || 'null'));
  // 브라우저 하나 = 사람 하나(newContext 마다 저장소가 따로)
  const person = () => b.newContext({ viewport: { width: 1707, height: 843 } });
  const open = async ctx => {
    const q = await ctx.newPage();
    watch(q);
    await q.goto(srv.url);
    await ready(q);
    return q;
  };
  // 그림에 틀 하나 넣고 + 저장 → 이름
  const saveAs = async (q, from, name) => {
    await q.click('[data-act="new"]');
    await q.click(`#tpls [data-tpl="${from}"]`);
    await q.click('[data-act="tplAdd"]');
    await q.fill('#tplName', name);
    await q.keyboard.press('Enter');
    await q.waitForFunction(nm => CD.lib.items.some(t => t.name === nm), name);
  };

  const ctx = await person();
  const p = await open(ctx);
  ok('기본 틀 10개 + [+ 저장]', (await chips(p)).length === 10 && !!(await p.$('[data-act="tplAdd"]')));

  // 1) 빈 그림에서 + 저장 → 막음
  await p.click('[data-act="tplAdd"]');
  ok('빈 그림 + 저장 = "그린 것이 없음"', /그린 것이 없음/.test(await toast(p)) && !(await p.$('#tplName')));

  // 2) TDMAH 넣고 + 저장 → 이름 칸(분자식으로 채움) → 이름 지어 저장
  await p.click('#tpls [data-tpl="b:Hf(NMe2)4"]');
  const nTdmah = await atoms(p);
  await p.keyboard.press('Escape');
  await p.click('[data-act="tplAdd"]');
  const pre = await p.inputValue('#tplName');
  ok('이름 칸 = 분자식으로 채움', pre === 'C8H24HfN4', pre);
  await p.fill('#tplName', '내 틀 Hf');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => CD.lib.items.length === 11);
  ok('+ 저장 → 틀 11개 · 이 브라우저 저장본에도', (await chips(p)).includes('내 틀 Hf') && ((await store(p)) || []).length === 11, await chips(p));

  // 3) 다시 열어도 남음
  await p.reload();
  await ready(p);
  ok('다시 열어도 남음', (await chips(p)).includes('내 틀 Hf'));

  // 4) 새 그림에 내 틀 넣기 → TDMAH 와 같은 그림
  const id = await p.evaluate(() => CD.lib.items.find(t => t.name === '내 틀 Hf').id);
  await p.click('[data-act="new"]');
  await p.click(`#tpls [data-tpl="${id}"]`);
  ok('내 틀 넣기 = 저장한 그림 그대로', (await atoms(p)) === nTdmah, { n: await atoms(p), nTdmah });

  // 5) 편집: 이름 바꾸기(Enter)
  await p.click('[data-act="tplEdit"]');
  ok('편집 → 줄마다 이름 칸 · 바꾸기 · ×', (await p.$$('#tpls .row')).length === 11 && (await p.textContent('#tplEditBtn')) === '완료');
  const row = `#tpls .row[data-id="${id}"]`;
  await p.fill(`${row} input`, 'Butoxy 시험');
  await p.keyboard.press('Enter');
  await p.waitForFunction(i => CD.lib.items.find(t => t.id === i).name === 'Butoxy 시험', id);
  ok('이름 바꾸기 → 저장본에도', (await store(p)).find(t => t.id === id).name === 'Butoxy 시험');

  // 6) 그림 바꾸기: CpHf 를 그리고 그 줄의 [바꾸기]
  await p.click('[data-act="tplEdit"]');
  await p.click('[data-act="new"]');
  await p.click('#tpls [data-tpl="b:CpHf(NMe2)3"]');
  const nCp = await atoms(p);
  await p.click('[data-act="tplEdit"]');
  await p.click(`${row} [data-act="tplRe"]`);
  await p.waitForFunction(i => CD.lib.items.find(t => t.id === i).title === 'C11H23HfN3', id);
  const saved = (await store(p)).find(t => t.id === id);
  ok('바꾸기 → 그 틀이 지금 그림으로', saved.mol.atoms.length === nCp && saved.title === 'C11H23HfN3', { atoms: saved.mol.atoms.length, nCp, title: saved.title });

  // 7) 지우기: × → [지우기] → 한 번 더
  await p.click(`${row} [data-act="tplDel"]`);
  ok('× 한 번 = 빨간 [지우기]로 확인', (await p.textContent(`${row} [data-act="tplDel"]`)) === '지우기' && (await count(p)) === 11);
  await p.click(`${row} [data-act="tplDel"]`);
  await p.waitForFunction(() => CD.lib.items.length === 10);
  ok('한 번 더 = 지움(저장본도)', !(await p.$(row)) && (await store(p)).length === 10);

  // 8) 기본 틀도 지우기 → [기본 틀 되살리기]
  const brow = '#tpls .row[data-id="b:Hf(NMe2)4"]';
  await p.click(`${brow} [data-act="tplDel"]`);
  await p.click(`${brow} [data-act="tplDel"]`);
  await p.waitForFunction(() => CD.lib.items.length === 9);
  ok('기본 틀 지움 → 되살리기 단추', !!(await p.$('[data-act="tplRestore"]')));
  await p.click('[data-act="tplRestore"]');
  await p.waitForFunction(() => CD.lib.items.length === 10);
  const order = (await store(p)).map(t => t.id);
  ok('되살리기 = 10개 · 제자리(3번째) · 단추 사라짐', !(await p.$('[data-act="tplRestore"]')) && order.length === 10 && order[2] === 'b:Hf(NMe2)4', order);
  await p.click('[data-act="tplEdit"]');

  // 9) 이름 칸에서 Esc = 취소
  await p.click('[data-act="tplAdd"]');
  await p.keyboard.press('Escape');
  ok('Esc = 저장 안 함', !(await p.$('#tplName')) && (await count(p)) === 10);

  // 10) 반응식(화살표·글)도 틀로 · 고른 것만
  await p.click('[data-act="new"]');
  await p.click('#tpls [data-tpl="b:Hf(NMe2)4"]');
  await p.evaluate(() => { const m = CD.ed.mol, a = m.addArrow(150, 0, 300, 0, 'fwd'); a.bot = 'THF, −78 °C'; m.addText(400, 0, '+ HNMe2'); CD.ed.changed(); });
  await p.keyboard.press('Control+a');
  await p.click('[data-act="tplAdd"]');
  await p.fill('#tplName', '반응식 틀');
  await p.click('[data-act="tplSave"]');
  await p.waitForFunction(() => CD.lib.items.length === 11);
  const sid = await p.evaluate(() => CD.lib.items.find(t => t.name === '반응식 틀').id);
  await p.click('[data-act="new"]');
  await p.click(`#tpls [data-tpl="${sid}"]`);
  const sch = await p.evaluate(() => ({ R: [...CD.ed.mol.R.values()].map(r => r.bot), T: [...CD.ed.mol.T.values()].map(t => t.text) }));
  ok('반응식 틀 = 화살표·조건 글·글까지 ([저장] 단추로)', sch.R.length === 1 && sch.R[0] === 'THF, −78 °C' && sch.T[0] === '+ HNMe2', sch);

  // 11) 이름에 따옴표·꺾쇠가 있어도 깨지지 않음
  await p.click('[data-act="tplAdd"]');
  await p.fill('#tplName', 'A "B" <C>');
  await p.keyboard.press('Enter');
  await p.waitForFunction(() => CD.lib.items.length === 12);
  ok('따옴표·꺾쇠 이름', (await chips(p)).includes('A "B" <C>'), await chips(p));

  // 12) 넓은 틀(반응식)을 그림 옆에 넣어도 겹치지 않음
  const right0 = await p.evaluate(() => CD.molBox(CD.ed.mol, CD.ed.ctx).x1);
  await p.click(`#tpls [data-tpl="${sid}"]`);
  const left1 = await p.evaluate(() => {
    const ed = CD.ed, m = ed.mol, xs = [...ed.sel.atoms].map(i => m.A.get(i).x);
    for (const i of ed.sel.arrows) xs.push(m.R.get(i).x1, m.R.get(i).x2);
    for (const i of ed.sel.texts) xs.push(m.T.get(i).x);
    return Math.min(...xs);
  });
  ok('넓은 틀 = 지금 그림 오른쪽에 떨어뜨려 놓음', left1 - right0 > 100, { right0: Math.round(right0), left1: Math.round(left1) });

  // 13) 새 판을 받으면 새로고침에 바로 보이게: 정적 파일은 매번 서버에 묻는다
  const cc = await p.evaluate(async () => (await fetch('js/app.js')).headers.get('cache-control'));
  ok('js = Cache-Control no-cache', /no-cache/.test(cc || ''), cc);

  // 14) 다른 사람(다른 브라우저)이 같은 주소로 들어오면 기본 틀만 — 서로의 틀이 섞이지 않는다
  const ctxB = await person();
  const q = await open(ctxB);
  const qc = await chips(q);
  ok('다른 사람 = 기본 틀 10개만(내 틀 안 보임)', qc.length === 10 && !qc.includes('반응식 틀'), qc);
  await saveAs(q, 'b:AlMe3', '남의 틀');
  await p.reload();
  await ready(p);
  const pc = await chips(p);
  ok('남이 저장한 틀은 내 화면에 없음 · 내 틀은 그대로', !pc.includes('남의 틀') && pc.includes('반응식 틀') && pc.length === 12, pc);
  await ctxB.close();

  // 15) 같은 브라우저의 다른 탭 — 저장하면 이 탭 목록에도 바로
  const p2 = await open(ctx);
  await saveAs(p2, 'b:AlMe3', '옆 탭 틀');
  await p.waitForFunction(() => [...document.querySelectorAll('#tpls [data-tpl]')].some(x => x.textContent === '옆 탭 틀'), null, { timeout: 3000 }).catch(() => {});
  ok('다른 탭에서 저장 → 이 탭에도 바로 보임', (await chips(p)).includes('옆 탭 틀'), await chips(p));

  // 16) 목록이 늦게 바뀐 탭에서 저장해도 다른 탭이 저장한 틀을 덮지 않음
  await saveAs(p2, 'b:AlMe3', '덮이면 안 됨');
  await p.waitForFunction(() => CD.lib.items.some(t => t.name === '덮이면 안 됨'));
  await p.evaluate(() => { CD.lib.items = CD.lib.items.filter(t => t.name !== '덮이면 안 됨'); }); // 아직 소식을 못 받은 탭처럼
  await saveAs(p, 'b:Hf(NMe2)4', '늦은 탭 틀');
  const names = (await store(p)).map(t => t.name);
  ok('늦은 탭 저장 = 두 탭 것 모두 남음', names.includes('덮이면 안 됨') && names.includes('늦은 탭 틀'), names);

  // 17) 이름을 고치는 사이 다른 탭에서 그 틀을 지우면 '없는 틀' 알림 · 그 줄 사라짐
  const lid = await p.evaluate(() => CD.lib.items.find(t => t.name === '늦은 탭 틀').id);
  await p.click('[data-act="tplEdit"]');
  await p.fill(`#tpls .row[data-id="${lid}"] input`, '없어진 틀');
  await p2.evaluate(i => CD.lib.op({ op: 'del', id: i }), lid);
  await p.waitForTimeout(200);
  await p.keyboard.press('Enter');
  await p.waitForFunction(i => !document.querySelector(`#tpls .row[data-id="${i}"]`), lid);
  ok('지워진 틀 고치기 = 없는 틀 알림 · 그 줄 사라짐', /없는 틀/.test(await toast(p)) && (await count(p)) === (await store(p)).length, await toast(p));
  await p.click('[data-act="tplEdit"]');
  await p2.close();

  // 18) 저장본이 깨져 있으면 기본 틀로 시작(오류 없이)
  await p.evaluate(() => localStorage.setItem('chemdraw.tpls', '{oops'));
  await p.reload();
  await ready(p);
  ok('깨진 저장본 = 기본 틀 10개', (await chips(p)).length === 10);

  // 19) 파일로 열기(서버 없음)도 같은 방식 — 이 브라우저에 저장
  const fp = await ctx.newPage();
  watch(fp, /font|woff2|CORS/i);
  await fp.goto(pathToFileURL(path.join(H.ROOT, 'app', 'index.html')).href);
  await ready(fp);
  ok('파일로 열기 · 기본 틀 10개', (await chips(fp)).length === 10);
  await saveAs(fp, 'b:AlMe3', '파일 틀');
  await fp.reload();
  await ready(fp);
  ok('파일로 열어도 다시 열면 남음', (await chips(fp)).includes('파일 틀'));

  ok('콘솔 오류 없음', errs.length === 0, errs);
  const fails = report();
  await b.close();
  await srv.close();
  process.exit(fails ? 1 : 0);
})();

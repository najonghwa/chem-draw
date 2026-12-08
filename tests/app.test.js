// 구조식 앱 시험(반응식 · 내보내기 · 저장 · 지우개 · 손 도구) — 실제 브라우저에서 마우스·키보드로
// node tests/app.test.js   (serve.py 를 임시 폴더로 따로 켜서 시험 — tests/helpers.js)
const H = require('./helpers');
(async () => {
  const srv = await H.startServer();
  const b = await H.launch();
  const p = await b.newPage({ viewport: { width: 1707, height: 843 } });
  const errs = [], { ok, report } = H.checker();
  p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(srv.url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.CD && CD.ed && document.querySelectorAll('#tpls [data-tpl]').length > 0);
  await p.evaluate(() => { if (!CD.ed.mol.isEmpty()) document.querySelector('button[data-act="new"]').click(); });
  await p.waitForTimeout(300);
  const B = 40;
  const S = (x, y) => p.evaluate(([x, y]) => { const r = document.getElementById('cv').getBoundingClientRect(), v = CD.ed.view; return { x: r.left + v.tx + x * v.s, y: r.top + v.ty + y * v.s }; }, [x, y]);
  const box = () => p.evaluate(() => CD.molBox(CD.ed.mol, CD.prep(CD.ed.mol)));
  const click = async (x, y) => { const q = await S(x, y); await p.mouse.click(q.x, q.y); await p.waitForTimeout(450); };
  const tool = t => p.click(`#tools button[data-tool="${t}"]`);
  const st = () => p.evaluate(() => ({ R: [...CD.ed.mol.R.values()], T: [...CD.ed.mol.T.values()], hist: CD.ed.hist.length, atoms: CD.ed.mol.A.size }));

  // 1) Hf(NMe2)4 틀
  await p.click('#tpls [data-tpl="b:Hf(NMe2)4"]');
  await p.keyboard.press('Escape');
  let bb = await box();
  const cy = (bb.y0 + bb.y1) / 2;
  // 2) 화살표 끌기
  await tool('arrow');
  const a0 = await S(bb.x1 + 1.2 * B, cy), a1 = await S(bb.x1 + 5.2 * B, cy + 6);
  await p.mouse.move(a0.x, a0.y); await p.mouse.down(); await p.mouse.move(a1.x, a1.y, { steps: 6 }); await p.mouse.up();
  await p.waitForTimeout(450);
  let s = await st();
  ok('화살표 하나 생김 · 가로로 맞춤(15° 단위)', s.R.length === 1 && Math.abs(s.R[0].y2 - s.R[0].y1) < 0.01, s.R[0]);
  const r = s.R[0], mx = (r.x1 + r.x2) / 2;
  // 3) 위 클릭 → 시약, 아래 클릭 → 용매·조건(두 줄)
  await click(mx, r.y1 - 0.5 * B);
  ok('위 빈 자리 클릭 = 입력칸', await p.evaluate(() => !document.getElementById('textEd').hidden && document.activeElement.id === 'textEd'));
  await p.keyboard.type('CpH (1.0 eq)');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  await click(mx, r.y1 + 0.5 * B);
  await p.keyboard.type('toluene, 80 °C');
  await p.keyboard.press('Shift+Enter');
  await p.keyboard.type('12 h');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  s = await st();
  ok('위·아래 글 저장', s.R[0].top === 'CpH (1.0 eq)' && s.R[0].bot === 'toluene, 80 °C\n12 h', { top: s.R[0].top, bot: s.R[0].bot });
  // 4) CpHf(NMe2)3 틀(자동으로 오른쪽에)
  await p.click('#tpls [data-tpl="b:CpHf(NMe2)3"]');
  await p.keyboard.press('Escape');
  bb = await box();
  // 5) 글 도구: "+ HNMe2"
  await tool('text');
  await click(bb.x1 + 1.6 * B, cy);
  await p.keyboard.type('+ HNMe2');
  await p.keyboard.press('Enter');
  await p.waitForTimeout(300);
  s = await st();
  ok('글 하나 생김', s.T.length === 1 && s.T[0].text === '+ HNMe2', s.T);
  // 6) 아래 첨자: HNMe2 의 2 만 작게, 조건 글 숫자는 그대로
  const sub = await p.evaluate(() => { const cx = CD.prep(CD.ed.mol); const blk = [...cx.sch.texts.values()][0]; return blk.parts.map(q => [q.t, Math.round(q.fs)]); });
  ok('HNMe2 의 2 = 아래 첨자', JSON.stringify(sub) === JSON.stringify([['+ HNMe', 21], ['2', 15]]), sub);
  const sub2 = await p.evaluate(() => { const cx = CD.prep(CD.ed.mol); const o = [...cx.sch.arrows.values()][0]; return o.bot.parts.map(q => [q.t, Math.round(q.fs)]).concat(o.top.parts.map(q => [q.t, Math.round(q.fs)])); });
  ok('조건 글의 숫자(80 °C · 12 h · 1.0)는 그대로', sub2.every(q => q[1] === 18), sub2);
  // 7) 화살표 클릭 = 모양 바꾸기 → ⇌ → ⇒ → →
  await tool('arrow');
  const kinds = [];
  for (let i = 0; i < 3; i++) { await click(mx - B, r.y1); kinds.push((await st()).R[0].kind); await p.waitForTimeout(150); }
  ok('화살표 클릭 = → ⇌ ⇒ 돌아가며', kinds.join(',') === 'eq,retro,fwd', kinds);
  // 8) 끝 끌기 = 늘이기
  const e0 = await S(r.x2, r.y2), e1 = await S(r.x2 + 1.5 * B, r.y2);
  await p.mouse.move(e0.x, e0.y); await p.mouse.down(); await p.mouse.move(e1.x, e1.y, { steps: 5 }); await p.mouse.up();
  await p.waitForTimeout(450);
  s = await st();
  ok('끝 끌기 = 1.5칸 늘어남', Math.abs(s.R[0].x2 - (r.x2 + 1.5 * B)) < 0.5, [r.x2, s.R[0].x2]);
  // 9) 되돌리기 → 늘이기 취소
  await p.keyboard.press('Control+z');
  s = await st();
  ok('Ctrl+Z = 늘이기 되돌림', Math.abs(s.R[0].x2 - r.x2) < 0.5);
  // 10) 선택 도구로 두 번 클릭(아래 글) = 조건 고치기
  await tool('select');
  const q = await S(mx, r.y1 + 0.6 * B);
  await p.mouse.dblclick(q.x, q.y);
  await p.waitForTimeout(200);
  const val = await p.evaluate(() => document.getElementById('textEd').value);
  ok('두 번 클릭 = 아래 글 고치기 칸', val === 'toluene, 80 °C\n12 h', val);
  await p.keyboard.press('Escape');
  // 11) 전체 선택 → 옮기기(화살표·글도 같이)
  await p.keyboard.press('Control+a');
  const sel = await p.evaluate(() => ({ a: CD.ed.sel.arrows.size, t: CD.ed.sel.texts.size }));
  ok('Ctrl+A = 화살표·글도 고름', sel.a === 1 && sel.t === 1, sel);
  const before = await st();
  const h0 = await S(r.x1 + 0.5 * B, r.y1), h1 = await S(r.x1 + 0.5 * B + 2 * B, r.y1 + B);
  await p.mouse.move(h0.x, h0.y); await p.mouse.down(); await p.mouse.move(h1.x, h1.y, { steps: 5 }); await p.mouse.up();
  await p.waitForTimeout(300);
  const after = await st();
  ok('고른 것 옮기면 화살표·글도 같이', Math.abs(after.R[0].x1 - before.R[0].x1 - 2 * B) < 0.5 && Math.abs(after.T[0].y - before.T[0].y - B) < 0.5);
  await p.keyboard.press('Control+z');
  await p.keyboard.press('Escape');
  // 12) 정보 칸: 조각마다 분자량
  const info = await p.evaluate(() => [...document.querySelectorAll('#info table.frag tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ')));
  ok('정보 칸 조각 표 = Hf(NMe2)4 354.80 · CpHf(NMe2)3 375.82', info.length === 2 && info[0].includes('354.80') && info[1].includes('375.82'), info);
  // 13) 내보내기: SVG 에 화살표·글 · PNG 만들기(SVG 글 안 띄어쓰기는 NBSP)
  const ex = await p.evaluate(async () => {
    const svg0 = CD.svgText(CD.ed.mol, { bg: '#fff' }), svg = svg0.replace(/ /g, ' ');
    const png = await CD.pngBlob(svg0, 2);
    return { poly: (svg.match(/<polygon/g) || []).length, hasTop: svg.includes('CpH (1.0 eq)'), hasBot: svg.includes('12 h'), png: png.size };
  });
  ok('SVG 에 화살촉·조건 글 · PNG 만들어짐', ex.poly >= 1 && ex.hasTop && ex.hasBot && ex.png > 1000, ex);
  // 14) 저장 형식(JSON) 왕복
  const rt = await p.evaluate(() => { const m = CD.Mol.from(JSON.parse(JSON.stringify(CD.ed.mol))); return { R: m.R.size, T: m.T.size, top: [...m.R.values()][0].top, nid: m.nid > Math.max(...m.R.keys(), ...m.T.keys()) }; });
  ok('JSON 왕복 = 화살표·글 유지', rt.R === 1 && rt.T === 1 && rt.top === 'CpH (1.0 eq)' && rt.nid, rt);
  // 15) 지우개로 글 · 화살표 지우기
  await tool('erase');
  s = await st();
  const tpos = await S(s.T[0].x, s.T[0].y);
  await p.mouse.click(tpos.x, tpos.y);
  await p.waitForTimeout(300);
  const ap = await S((s.R[0].x1 + s.R[0].x2) / 2 - B, s.R[0].y1);
  await p.mouse.click(ap.x, ap.y);
  await p.waitForTimeout(300);
  s = await st();
  ok('지우개 = 글·화살표 지움', s.R.length === 0 && s.T.length === 0, { R: s.R.length, T: s.T.length });
  // 16) 손 도구 = 화면 이동(원자 위에서 끌어도 그림은 그대로)
  const view = () => p.evaluate(() => ({ ...CD.ed.view }));
  const molStr = () => p.evaluate(() => JSON.stringify(CD.ed.mol));
  const cursor = () => p.evaluate(() => getComputedStyle(document.getElementById('cv')).cursor);
  await tool('hand');
  const cur0 = await cursor();
  let v0 = await view(), m0 = await molStr(), n0 = (await st()).hist;
  const at = await p.evaluate(() => { const a = [...CD.ed.mol.A.values()][0]; return { x: a.x, y: a.y }; });
  const g0 = await S(at.x, at.y);
  await p.mouse.move(g0.x, g0.y); await p.mouse.down(); await p.mouse.move(g0.x + 120, g0.y + 60, { steps: 6 });
  const cur1 = await cursor();
  await p.mouse.up();
  await p.waitForTimeout(200);
  let v1 = await view();
  ok('손 도구 = 화면 이동 · 그림 그대로', Math.abs(v1.tx - v0.tx - 120) < 1 && Math.abs(v1.ty - v0.ty - 60) < 1 && (await molStr()) === m0 && (await st()).hist === n0, { dx: v1.tx - v0.tx, dy: v1.ty - v0.ty });
  ok('손 커서(끄는 동안 쥔 손)', cur0 === 'grab' && cur1 === 'grabbing' && (await cursor()) === 'grab', [cur0, cur1]);
  await p.mouse.dblclick(g0.x + 120, g0.y + 60);
  await p.waitForTimeout(250);
  ok('손 도구로 두 번 클릭해도 입력칸 안 열림', await p.evaluate(() => document.getElementById('labelEd').hidden && document.getElementById('textEd').hidden) && (await molStr()) === m0);
  // 17) 선택 도구에서 Space+끌기 = 화면 이동(그림 그대로)
  await tool('select');
  v0 = await view(); m0 = await molStr();
  const g1 = await S(at.x, at.y);
  await p.mouse.move(g1.x, g1.y);
  await p.keyboard.down('Space');
  await p.mouse.down(); await p.mouse.move(g1.x - 80, g1.y + 40, { steps: 5 }); await p.mouse.up();
  await p.keyboard.up('Space');
  await p.waitForTimeout(200);
  v1 = await view();
  ok('Space+끌기 = 화면 이동 · 그림 그대로', Math.abs(v1.tx - v0.tx + 80) < 1 && Math.abs(v1.ty - v0.ty - 40) < 1 && (await molStr()) === m0, { dx: v1.tx - v0.tx, dy: v1.ty - v0.ty });
  // 18) 붙여넣기 = 새로 생긴 것만 고른 채(원본이 같이 끌려가지 않게)
  await p.click('[data-act="new"]');
  await p.click('#tpls [data-tpl="b:AlMe3"]');
  await p.keyboard.press('Control+a');
  await p.keyboard.press('Control+c');
  const pm = await S(300, 200);
  await p.mouse.move(pm.x, pm.y);
  await p.keyboard.press('Control+v');
  const ps = await p.evaluate(() => ({ atoms: CD.ed.mol.A.size, sel: CD.ed.sel.atoms.size }));
  ok('붙여넣기 = 사본만 고름', ps.atoms === 8 && ps.sel === 4, ps);
  // 19) 한글 입력 상태(key 가 'Process'·'ㅋ')에서도 원자 글쇠 · Ctrl+Z
  const ime = await p.evaluate(() => {
    const ed = CD.ed, a = [...ed.mol.A.values()].find(x => x.el === 'Al'), n = ed.mol.A.size;
    ed.hover = { type: 'atom', id: a.id };
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Process', code: 'KeyN', bubbles: true }));
    const el = ed.mol.A.get(a.id).el;
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ㅋ', code: 'KeyZ', ctrlKey: true, bubbles: true }));
    return { el, undone: [...ed.mol.A.values()].filter(x => x.el === 'Al').length, n, n2: ed.mol.A.size };
  });
  ok('한글 입력 상태에서도 N 글쇠 · Ctrl+Z', ime.el === 'N' && ime.undone === 2 && ime.n2 === ime.n, ime);
  // 20) 결합을 빠르게 두 번 클릭 = 두 번 누른 것(원자가 생기거나 입력칸이 뜨지 않음)
  const onBond = () => p.evaluate(() => ({ atoms: CD.ed.mol.A.size, order: [...CD.ed.mol.B.values()].map(x => x.order).join(), input: !document.getElementById('labelEd').hidden, picked: CD.ed.sel.bonds.size }));
  await p.click('[data-act="new"]');
  await tool('b1');
  await click(0, 0);
  const ends = await p.evaluate(() => [...CD.ed.mol.A.values()].map(a => [a.x, a.y]));
  const mid = await S((ends[0][0] + ends[1][0]) / 2, (ends[0][1] + ends[1][1]) / 2);
  await p.mouse.dblclick(mid.x, mid.y);
  await p.waitForTimeout(450);
  let ob = await onBond();
  ok('결합 빠르게 두 번 클릭 = 단일 → 삼중 · 원자 그대로', ob.atoms === 2 && ob.order === '3' && !ob.input, ob);
  await tool('select');
  await p.mouse.dblclick(mid.x, mid.y);
  await p.waitForTimeout(450);
  ob = await onBond();
  ok('선택 도구로 결합 두 번 클릭 = 고르기만', ob.atoms === 2 && ob.order === '3' && !ob.input && ob.picked === 1, ob);
  await tool('erase');
  const tip = await S(ends[0][0], ends[0][1]);
  await p.mouse.dblclick(tip.x, tip.y);
  await p.waitForTimeout(450);
  ob = await onBond();
  ok('지우개로 원자 두 번 클릭 = 지우기만', ob.atoms === 1 && !ob.input, ob);
  // 21) 되돌리기 기록이 가득 차도(300) 빈 곳 두 번 클릭 = 이름표 넣을 원자 하나
  await p.click('[data-act="new"]');
  await p.evaluate(() => { for (let i = 0; i < 300; i++) CD.ed.snap(); });
  await tool('b1');
  const blank = await S(120, 80);
  await p.mouse.dblclick(blank.x, blank.y);
  await p.waitForTimeout(250);
  ob = await onBond();
  const bonds = await p.evaluate(() => CD.ed.mol.B.size);
  await p.keyboard.press('Escape');
  ok('기록 300 넘어도 빈 곳 두 번 클릭 = 원자 하나', ob.atoms === 1 && bonds === 0 && ob.input, { atoms: ob.atoms, bonds, input: ob.input });
  ok('콘솔 오류 없음', errs.length === 0, errs);
  const fails = report();
  await b.close();
  await srv.close();
  process.exit(fails ? 1 : 0);
})();

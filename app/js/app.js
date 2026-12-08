/* 화면 묶기: 도구 막대 · 원자/작용기/틀 · 정보 · 파일 */
(function () {
  'use strict';
  const CD = window.CD, ed = CD.ed, $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const PI = Math.PI;

  /* ---------- 아이콘 ---------- */
  function pts(n, r, cx, cy) {
    const f0 = -PI / 2 + (n % 4 === 0 ? PI / n : 0), out = [];
    for (let k = 0; k < n; k++) out.push([cx + r * Math.cos(f0 + (2 * PI * k) / n), cy + r * Math.sin(f0 + (2 * PI * k) / n)]);
    return out;
  }
  const pg = p => `<polygon points="${p.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}"/>`;
  const ring = n => pg(pts(n, 8.6, 12, 12.6));
  function benz() {
    const p = pts(6, 8.6, 12, 12), q = p.map(v => [12 + (v[0] - 12) * 0.68, 12 + (v[1] - 12) * 0.68]);
    let s = pg(p);
    for (const k of [0, 2, 4]) s += `<path d="M${q[k][0].toFixed(1)} ${q[k][1].toFixed(1)}L${q[k + 1][0].toFixed(1)} ${q[k + 1][1].toFixed(1)}"/>`;
    return s;
  }
  function hash() {
    let s = '';
    for (let i = 0; i <= 5; i++) {
      const t = i / 5, x = 5 + 14 * t, y = 19 - 14 * t, h = (0.5 + 3 * t) / Math.SQRT2;
      s += `<path d="M${(x - h).toFixed(1)} ${(y - h).toFixed(1)}L${(x + h).toFixed(1)} ${(y + h).toFixed(1)}"/>`;
    }
    return s;
  }
  const IC = {
    select: '<path d="M6 3.5l11.5 8.2-5 1.2 2.9 5.4-2.2 1.1-2.9-5.4-3.8 3.4z" fill="currentColor" stroke="none"/>',
    hand: '<path d="M7.5 14.5V7a1.5 1.5 0 0 1 3 0v4.5"/><path d="M10.5 11V5a1.5 1.5 0 0 1 3 0v6"/><path d="M13.5 11V6a1.5 1.5 0 0 1 3 0v5.5"/><path d="M16.5 11.5v-3a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.6a5.4 5.4 0 0 1-4-1.8L4.5 15.6a1.5 1.5 0 0 1 2.2-2l.8.9"/>',
    erase: '<path d="M14.6 4.2l5.2 5.2-8.9 8.9H6.2l-2.4-2.4z"/><path d="M9.5 9.3l5.2 5.2M12.5 18.3H20"/>',
    b1: '<path d="M5 19L19 5"/>',
    b2: '<path d="M4 16.5L16.5 4M7.5 20L20 7.5"/>',
    b3: '<path d="M3.5 14.5L14.5 3.5M5.8 18.2L18.2 5.8M9.5 20.5L20.5 9.5"/>',
    chain: '<path d="M3 15.5l4.5-7 4.5 7 4.5-7 4.5 7"/>',
    bw: '<path d="M5 19L17.6 4.6 20.4 7.4z" fill="currentColor"/>',
    bh: hash(),
    bd: '<path d="M4.5 19.5L15 9"/><path d="M19.5 4.5l-7.2 2.6 4.6 4.6z" fill="currentColor"/>',
    eta: '<path d="M12 3.2l4.4 3.2-1.7 5.1H9.3L7.6 6.4z"/><path d="M12 8v8.5"/><circle cx="12" cy="19" r="2.3" fill="currentColor"/>',
    'chg+': '<circle cx="12" cy="12" r="8"/><path d="M12 8v8M8 12h8"/>',
    'chg-': '<circle cx="12" cy="12" r="8"/><path d="M8 12h8"/>',
    r3: ring(3), r4: ring(4), r5: ring(5), r6: ring(6), r7: ring(7), r8: ring(8),
    rbz: benz(),
    rcp: ring(5) + '<circle cx="12" cy="13.2" r="3.6"/>',
    arrow: '<path d="M3 12h13.5"/><path d="M21 12l-6.5-3.6v7.2z" fill="currentColor"/>',
    text: '<path d="M5.5 5.5h13M12 5.5v13.5M9.5 19h5"/>'
  };
  const TOOLS = [
    ['select', '선택 · 옮기기 (Shift = 더 고르기, 위 손잡이 = 돌리기)'], ['hand', '손 · 화면 이동 (Space+끌기 · 휠 단추 끌기도)'],
    ['erase', '지우개 (끌면 연달아)'], '|',
    ['b1', '단일 결합 (결합 클릭 = 차수 바꾸기)'], ['b2', '이중 결합 (다시 클릭 = 위치 바꾸기)'],
    ['b3', '삼중 결합'], ['chain', '사슬 (끌기)'],
    ['bw', '쐐기 결합 (다시 클릭 = 방향 바꾸기)'], ['bh', '점선 쐐기 결합'],
    ['bd', '배위 결합 → (다시 클릭 = 방향 바꾸기)'], ['eta', 'η 결합 (고리 가운데 ↔ 금속 끌기)'],
    ['chg+', '전하 +'], ['chg-', '전하 −'], '|',
    ['r3', '3원 고리'], ['r4', '4원 고리'], ['r5', '5원 고리'], ['r6', '6원 고리'], ['r7', '7원 고리'], ['r8', '8원 고리'],
    ['rbz', '벤젠'], ['rcp', 'Cp 고리'], '|',
    ['arrow', '반응 화살표 (클릭·끌기 · 화살표 클릭 = → ⇌ ⇒ · 끝 끌기 = 늘이기 · 위/아래 클릭 = 시약·용매·조건)'],
    ['text', '글 (클릭 = 쓰기 · +, 번호, 수율 등 · Shift+Enter 줄 바꿈)']
  ];
  const ELS = ['C', 'H', 'N', 'O', 'S', 'P', 'F', 'Cl', 'Br', 'I', 'Si', 'B', 'Al', 'Ti', 'Zr', 'Hf', 'Ta'];
  const GRPS = ['Me', 'Et', 'iPr', 'tBu', 'Ph', 'OMe', 'OEt', 'OiPr', 'OtBu', 'NMe2', 'NEt2', 'NEtMe', 'SiMe3', 'Cp', 'Cp*', 'MeCp', 'EtCp', 'CO'];
  // 화학식 숫자(글자·괄호 바로 뒤)만 아래 첨자 — 그림의 글 규칙과 같게
  const sub = s => CD.esc(s).replace(/([A-Za-z)\]])(\d+)/g, '$1<sub>$2</sub>');
  const attr = s => CD.esc(s).replace(/"/g, '&quot;');

  /* ---------- 만들기 ---------- */
  $('#tools').innerHTML = TOOLS.map(t => (t === '|' ? '<i class="sep"></i>' : `<button data-tool="${t[0]}" title="${t[1]}"><svg viewBox="0 0 24 24">${IC[t[0]]}</svg></button>`)).join('');
  $('#els').innerHTML = ELS.map(e => `<button data-el="=${e}">${e}</button>`).join('') + '<button data-pt title="주기율표">…</button>';
  $('#grps').innerHTML = GRPS.map(g => `<button data-el="${g}">${sub(g)}</button>`).join('');
  $('#ptable').innerHTML = CD.ELIST.map(s => {
    const e = CD.EL[s], col = e.f ? 3 + e.f : e.group, row = e.f ? (e.period === 6 ? 9 : 10) : e.period;
    return `<button data-el="=${s}" style="grid-column:${col};grid-row:${row}" title="${e.z} ${s}">${s}</button>`;
  }).join('');

  function markTool() {
    $$('#tools button').forEach(b => b.classList.toggle('on', b.dataset.tool === ed.tool));
    $$('[data-el]').forEach(b => b.classList.toggle('on', ed.tool === 'atom' && ed.elem === b.dataset.el));
  }

  /* ---------- 알림 ---------- */
  let tT = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(tT);
    tT = setTimeout(() => { t.hidden = true; }, 1800);
  }
  CD.toast = toast;

  /* ---------- 정보 ---------- */
  let lastSmiles = '';
  function updateInfo() {
    const ids = ed.selIds(), useSel = ids.size > 0, m = ed.mol;
    const fm = m.formula(useSel ? [...ids] : null), H = CD.hill(fm.cnt);
    $('#infoTitle').textContent = useSel ? '정보 · 선택' : '정보';
    if (!H.length) { $('#info').innerHTML = '<p class="empty">—</p>'; lastSmiles = ''; return; }
    const c = fm.chg;
    const fmt = (h, q) => h.map(([e, n]) => e + (n > 1 ? `<sub>${n}</sub>` : '')).join('') + (q ? `<sup>${Math.abs(q) > 1 ? Math.abs(q) : ''}${q > 0 ? '+' : '−'}</sup>` : '');
    const formula = fmt(H, c);
    const mw = CD.mass(fm.cnt, 'm'), ex = CD.mass(fm.cnt, 'mono') - c * 0.000548579909;
    const comp = H.map(([e, n]) => `<tr><td>${e}</td><td>${n}</td><td>${((CD.EL[e].m * n) / mw * 100).toFixed(2)}</td></tr>`).join('');
    // 조각이 여럿이면(반응식 등) 조각마다 분자식·분자량 — 왼쪽→오른쪽, 위 줄부터
    const fr = [];
    if (!useSel) for (const cp of m.components()) {
      const real = cp.filter(id => m.A.get(id).el !== '*');
      if (!real.length) continue;
      const f1 = m.formula(cp), h1 = CD.hill(f1.cnt);
      if (!h1.length) continue;
      const x = real.reduce((s, id) => s + m.A.get(id).x, 0) / real.length, y = real.reduce((s, id) => s + m.A.get(id).y, 0) / real.length;
      fr.push({ row: Math.round(y / (5 * CD.BOND)), x, f: fmt(h1, f1.chg), mw: CD.mass(f1.cnt, 'm') });
    }
    fr.sort((a, b) => a.row - b.row || a.x - b.x);
    const many = fr.length > 1;
    try { lastSmiles = CD.toSmiles(m, useSel ? ids : null); } catch (e) { lastSmiles = ''; }
    $('#info').innerHTML =
      `<table class="kv"><tr><th>분자식${many ? '(합)' : ''}</th><td class="formula">${formula}</td></tr>` +
      `<tr><th>분자량${many ? '(합)' : ''}</th><td>${mw.toFixed(2)}</td></tr><tr><th>정확한 질량</th><td>${ex.toFixed(4)}</td></tr></table>` +
      (many ? `<table class="comp frag"><thead><tr><th>조각</th><th>분자량</th></tr></thead><tbody>${fr.map(q => `<tr><td>${q.f}</td><td>${q.mw.toFixed(2)}</td></tr>`).join('')}</tbody></table>` : '') +
      `<table class="comp"><thead><tr><th>원소</th><th>개수</th><th>질량 %</th></tr></thead><tbody>${comp}</tbody></table>` +
      (fm.unk.length ? `<div class="warn">모르는 라벨 (식에서 빠짐): ${fm.unk.map(CD.esc).join(', ')}</div>` : '') +
      `<div class="smi"><div class="row"><span>SMILES</span><button data-act="copySmiles">복사</button></div><code>${CD.esc(lastSmiles)}</code></div>`;
  }

  /* ---------- 파일 ---------- */
  let handle = null, docName = '구조식';
  function openText(txt, name) {
    try {
      const m = /^\s*\{/.test(txt) ? CD.Mol.from(JSON.parse(txt)) : CD.fromMolfile(txt);
      ed.load(m);
      docName = name.replace(/\.[^.]+$/, '');
      toast(name + ' 열림');
      return true;
    } catch (e) { toast('열기 실패: ' + e.message); return false; }
  }
  async function open() {
    if (window.showOpenFilePicker) {
      try {
        const [h] = await window.showOpenFilePicker({ types: [{ description: '구조식 · Molfile', accept: { 'application/json': ['.json'], 'chemical/x-mdl-molfile': ['.mol', '.sdf'] } }] });
        const f = await h.getFile();
        handle = openText(await f.text(), f.name) && /\.json$/i.test(f.name) ? h : null;
        return;
      } catch (e) { if (e.name === 'AbortError') return; }
    }
    $('#fileIn').click();
  }
  async function save() {
    const data = JSON.stringify(ed.mol);
    if (window.showSaveFilePicker) {
      try {
        if (!handle) handle = await window.showSaveFilePicker({ suggestedName: docName + '.json', types: [{ description: '구조식', accept: { 'application/json': ['.json'] } }] });
        const w = await handle.createWritable();
        await w.write(data);
        await w.close();
        docName = handle.name.replace(/\.[^.]+$/, '');
        toast(handle.name + ' 저장됨');
        return;
      } catch (e) { if (e.name === 'AbortError') return; handle = null; }
    }
    CD.download(docName + '.json', data, 'application/json');
    toast(docName + '.json 내려받음');
  }
  CD.app = { save };
  $('#fileIn').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) openText(await f.text(), f.name);
  });
  const stage = $('#stage');
  stage.addEventListener('dragover', e => e.preventDefault());
  stage.addEventListener('drop', async e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) { handle = null; openText(await f.text(), f.name); }
  });

  /* ---------- 내보내기 ---------- */
  function outMol() { return ed.hasSel() ? CD.subMol(ed.mol, ed.selIds(), ed.sel) : ed.mol; }
  function svgOut(bg) {
    const m = outMol();
    if (m.isEmpty()) { toast('그린 것이 없음'); return null; }
    return CD.svgText(m, bg ? { bg } : undefined);
  }
  // 클립보드 그림은 흰 바탕(투명 PNG 를 오피스가 검은 바탕으로 붙이는 일을 막는다)
  // https·localhost 가 아닌 주소(http://서버:포트)는 브라우저가 클립보드를 막는다 → 같은 그림을 PNG 로 내려받기
  async function copyImg() {
    const s = svgOut('#fff');
    if (!s) return;
    if (!navigator.clipboard || !window.ClipboardItem) {
      CD.download(docName + '.png', await CD.pngBlob(s, 4, 384));
      toast('http 주소라 복사 막힘 · PNG 내려받음');
      return;
    }
    try {
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': CD.pngBlob(s, 2) })]);
      toast('그림 복사됨 · 붙여넣기 Ctrl+V');
    } catch (e) { toast('복사 안 됨: ' + e.message); }
  }

  /* ---------- 틀 넣기 ---------- */
  function insertTpl(id) {
    const t = CD.lib.items.find(x => x.id === id);
    if (!t) return;
    const fr = JSON.parse(JSON.stringify(t.mol)), r = $('#cv').getBoundingClientRect(), v = ed.view, B = CD.BOND;
    let at = { x: (r.width / 2 - v.tx) / v.s, y: (r.height / 2 - v.ty) / v.s };
    // 조각의 왼쪽 끝이 지금 그림 오른쪽 끝에서 결합 3칸 — 넓은 틀(반응식)도 겹치지 않게
    const xs = (fr.atoms || []).map(a => a.x).concat((fr.texts || []).map(q => q.x), ...(fr.arrows || []).map(q => [q.x1, q.x2]));
    const w = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    const bb = ed.mol.isEmpty() ? null : CD.molBox(ed.mol, ed.ctx);
    if (bb) at = { x: bb.x1 + 3 * B + w / 2, y: (bb.y0 + bb.y1) / 2 };
    ed.insert(fr, at);
    const sx = (at.x + w / 2) * v.s + v.tx;
    if (sx > r.width - 60) ed.fit();
  }

  /* ---------- 틀 모음: + 저장 · 편집(이름 · 바꾸기 · 지우기 · 되살리기) ---------- */
  const lib = CD.lib, tps = { edit: false, adding: false, del: null };
  const plainFormula = m => CD.hill(m.formula(null).cnt).map(([e, n]) => e + (n > 1 ? n : '')).join('');
  // 틀로 담을 그림: 고른 것(없으면 전체) — 화살표·글도 함께
  function tplFrag() {
    const m = outMol();
    if (m.isEmpty()) { toast('그린 것이 없음'); return null; }
    return { mol: JSON.parse(JSON.stringify(m)), title: plainFormula(m) };
  }
  function renderTpls() {
    const box = $('#tpls');
    $('#tplEditBtn').textContent = tps.edit ? '완료' : '편집';
    if (!tps.edit) {
      box.className = 'chips';
      box.innerHTML = lib.items.map(t => `<button data-tpl="${attr(t.id)}" title="${attr(t.title || t.name)}">${sub(t.name)}</button>`).join('') +
        (tps.adding
          ? '<span class="tplnew"><input id="tplName" maxlength="60" spellcheck="false" autocomplete="off" placeholder="이름"><button data-act="tplSave" class="pri">저장</button></span>'
          : '<button data-act="tplAdd" class="add" title="지금 그림(고른 것이 있으면 그것)을 틀로">+ 저장</button>');
      return;
    }
    box.className = 'tpled';
    box.innerHTML = lib.items.map(t => `<div class="row" data-id="${attr(t.id)}">` +
      `<input value="${attr(t.name)}" maxlength="60" spellcheck="false" autocomplete="off" title="이름 · Enter">` +
      '<button data-act="tplRe" title="지금 그림(고른 것이 있으면 그것)으로 바꾸기">바꾸기</button>' +
      `<button data-act="tplDel" class="del${tps.del === t.id ? ' on' : ''}" title="지우기">${tps.del === t.id ? '지우기' : '×'}</button></div>`).join('') +
      (lib.missing().length ? '<button data-act="tplRestore" class="restore">기본 틀 되살리기</button>' : '');
  }
  function tplRun(o, done) {
    try { lib.op(o); if (done) toast(done); }
    catch (e) {
      toast('틀 저장 안 됨: ' + (e.name === 'QuotaExceededError' ? '저장 공간 부족' : e.message));
      lib.load();
    }
    renderTpls();
  }
  // 고치려던 틀을 그사이 다른 탭에서 지움
  function gone() { toast('틀 저장 안 됨: 없는 틀'); renderTpls(); }
  function tplSave() {
    const inp = $('#tplName'), name = inp.value.trim();
    if (!name) { inp.focus(); return; }
    const fr = tplFrag();
    tps.adding = false;
    if (!fr) { renderTpls(); return; }
    tplRun({ op: 'add', item: { id: lib.newId(), name, title: fr.title, mol: fr.mol } }, name + ' 틀 저장');
  }
  function tplAct(a, b) {
    const row = b.closest('[data-id]'), id = row && row.dataset.id, t = id && lib.items.find(x => x.id === id);
    if (row && !t) { gone(); return; }
    if (a !== 'tplDel') tps.del = null;
    switch (a) {
      case 'tplEdit': tps.edit = !tps.edit; tps.adding = false; renderTpls(); break;
      case 'tplAdd': {
        const fr = tplFrag();
        if (!fr) return;
        tps.adding = true;
        renderTpls();
        const inp = $('#tplName');
        inp.value = fr.title;
        inp.focus();
        inp.select();
        break;
      }
      case 'tplSave': tplSave(); break;
      case 'tplRe': { const fr = t && tplFrag(); if (fr) tplRun({ op: 'set', id, fields: fr }, t.name + ' 바꿈'); break; }
      case 'tplDel':
        if (!t) break;
        if (tps.del === id) { tps.del = null; tplRun({ op: 'del', id }, t.name + ' 지움'); }
        else { tps.del = id; renderTpls(); }
        break;
      case 'tplRestore': tplRun({ op: 'restore', items: lib.seeds() }, '기본 틀 되살림'); break;
    }
  }
  const tplBox = $('#tpls');
  // 저장 단추를 눌러도 이름 칸이 포커스를 잃지 않게
  tplBox.addEventListener('mousedown', e => { if (e.target.closest('[data-act="tplSave"]')) e.preventDefault(); });
  tplBox.addEventListener('keydown', e => {
    const inp = e.target;
    if (inp.tagName !== 'INPUT' || e.isComposing) return;
    if (inp.id === 'tplName') {
      if (e.key === 'Enter') { e.preventDefault(); tplSave(); }
      else if (e.key === 'Escape') { tps.adding = false; renderTpls(); }
      return;
    }
    if (e.key === 'Enter') inp.blur();
    else if (e.key === 'Escape') { const t = lib.items.find(x => x.id === inp.closest('[data-id]').dataset.id); if (t) inp.value = t.name; inp.blur(); }
  });
  // 이름 바꾸기 — Enter 나 칸을 벗어날 때
  tplBox.addEventListener('change', e => {
    const row = e.target.closest('[data-id]'), t = row && lib.items.find(x => x.id === row.dataset.id);
    if (!row) return;
    if (!t) { gone(); return; }
    const name = e.target.value.trim();
    if (!name) { e.target.value = t.name; return; }
    if (name !== t.name) tplRun({ op: 'set', id: t.id, fields: { name } }, '이름 바꿈');
  });
  // 새 틀 이름 칸 밖을 누르면 취소
  tplBox.addEventListener('focusout', e => {
    if (e.target.id === 'tplName' && tps.adding) { tps.adding = false; setTimeout(renderTpls, 0); }
  });

  /* ---------- 단추 ---------- */
  // 글 복사 — http 주소에서도 되게 옛 방식(execCommand)으로 한 번 더
  function copyText(t) {
    if (navigator.clipboard) return navigator.clipboard.writeText(t);
    const ta = document.createElement('textarea');
    ta.value = t;
    ta.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy'));
  }

  async function act(a) {
    const s = a === 'png' || a === 'svg' ? svgOut() : null;
    switch (a) {
      case 'new': if (!ed.mol.isEmpty()) { ed.load(new CD.Mol()); handle = null; docName = '구조식'; } break;
      case 'open': open(); break;
      case 'save': save(); break;
      case 'undo': ed.undo(); break;
      case 'redo': ed.redo(); break;
      case 'flipH': ed.flip('h'); break;
      case 'flipV': ed.flip('v'); break;
      case 'zoomIn': ed.zoomBy(1.2); break;
      case 'zoomOut': ed.zoomBy(1 / 1.2); break;
      case 'fit': ed.fit(); break;
      case 'copyImg': copyImg(); break;
      case 'png': if (s) CD.download(docName + '.png', await CD.pngBlob(s, 4, 384)); break;
      case 'svg': if (s) CD.download(docName + '.svg', s, 'image/svg+xml'); break;
      case 'mol': if (ed.mol.A.size) CD.download(docName + '.mol', CD.toMolfile(outMol()), 'chemical/x-mdl-molfile'); break;
      case 'copySmiles':
        try { await copyText(lastSmiles); toast('SMILES 복사됨'); } catch (e) { toast('복사 안 됨'); }
        break;
    }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    const pt = $('#ptable');
    if (!pt.hidden && !e.target.closest('#ptable') && !(b && 'pt' in b.dataset)) pt.hidden = true;
    if (!b) return;
    if (b.dataset.tool) ed.setTool(b.dataset.tool);
    else if (b.dataset.el) { ed.setTool('atom', b.dataset.el); if (b.closest('#ptable')) pt.hidden = true; }
    else if ('pt' in b.dataset) pt.hidden = !pt.hidden;
    else if (b.dataset.tpl) insertTpl(b.dataset.tpl);
    else if (b.dataset.act && b.dataset.act.startsWith('tpl')) tplAct(b.dataset.act, b);
    else if (b.dataset.act) act(b.dataset.act);
  });

  /* ---------- 시작 ---------- */
  let tS = 0;
  ed.onChange = () => {
    updateInfo();
    clearTimeout(tS);
    tS = setTimeout(() => { try { localStorage.setItem('chemdraw.doc', JSON.stringify(ed.mol)); } catch (e) { /* 저장 공간 없음 */ } }, 300);
  };
  ed.onSel = updateInfo;
  ed.onTool = markTool;
  ed.onView = () => { $('#zoom').textContent = Math.round(ed.view.s * 100) + '%'; };
  ed.init();
  try {
    const saved = localStorage.getItem('chemdraw.doc');
    if (saved) { ed.mol = CD.Mol.from(JSON.parse(saved)); ed.render(); if (!ed.mol.isEmpty()) ed.fit(); }
  } catch (e) { /* 망가진 저장본은 무시 */ }
  updateInfo();
  markTool();
  lib.load();
  renderTpls();
  // 다른 탭에서 틀을 바꾸면 — 이름을 적는 중이 아니면 바로 새로
  lib.onChange = () => { const a = document.activeElement; if (!(a && a.tagName === 'INPUT' && tplBox.contains(a))) renderTpls(); };
  // 창 크기가 바뀌어도 그림이 그림판 가운데를 지키게
  let cvW = 0, cvH = 0;
  new ResizeObserver(([en]) => {
    const { width: w, height: h } = en.contentRect;
    if (cvW && cvH && w && h) { ed.view.tx += (w - cvW) / 2; ed.view.ty += (h - cvH) / 2; ed.applyView(); }
    if (w && h) { cvW = w; cvH = h; }
    ed.drawUI();
  }).observe($('#cv'));
})();

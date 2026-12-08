/* 편집기: 상태 · 화면 · 입력 (도구 동작은 tools.js) */
(function () {
  'use strict';
  const CD = window.CD, G = CD.geo, B = CD.BOND;
  const svg = document.getElementById('cv');
  const gW = document.getElementById('world'), gH = document.getElementById('lyrH'), gM = document.getElementById('lyrM'), gU = document.getElementById('lyrU');
  const inp = document.getElementById('labelEd'), tx = document.getElementById('textEd');
  const SEL = 'rgba(29,78,216,.22)', HOV = '#1d4ed8';

  const ed = (CD.ed = {
    mol: new CD.Mol(), tool: 'b1', elem: 'N',
    sel: { atoms: new Set(), bonds: new Set(), arrows: new Set(), texts: new Set() },
    hover: null, view: { tx: 0, ty: 0, s: 1 }, hist: [], fut: [], snaps: 0,
    drag: null, preview: null, ctx: null, clip: null, lastClick: null, rotH: null, mouse: null,
    onChange: null, onSel: null, onView: null, onTool: null
  });

  const KIND = t => (['select', 'hand', 'erase', 'chain', 'eta', 'atom', 'arrow', 'text'].includes(t) ? t : t.startsWith('chg') ? 'charge' : t[0] === 'r' ? 'ring' : 'bond');
  ed.kind = () => KIND(ed.tool);
  const same = (a, b) => (!a && !b) || (a && b && a.type === b.type && a.id === b.id && a.part === b.part && !!a.slot === !!b.slot);
  const f = v => Math.round(v * 100) / 100;

  /* ---------- 보기 ---------- */
  ed.applyView = function () {
    const v = ed.view;
    gW.setAttribute('transform', `translate(${f(v.tx)},${f(v.ty)}) scale(${v.s})`);
    if (ed.onView) ed.onView();
  };
  ed.pt = function (e) {
    const r = svg.getBoundingClientRect(), v = ed.view;
    return { x: (e.clientX - r.left - v.tx) / v.s, y: (e.clientY - r.top - v.ty) / v.s };
  };
  ed.zoomAt = function (mx, my, k) {
    const v = ed.view, s2 = Math.min(6, Math.max(0.25, v.s * k));
    v.tx = mx - ((mx - v.tx) * s2) / v.s;
    v.ty = my - ((my - v.ty) * s2) / v.s;
    v.s = s2;
    ed.applyView(); ed.drawHL(); ed.drawUI();
  };
  ed.zoomBy = k => { const r = svg.getBoundingClientRect(); ed.zoomAt(r.width / 2, r.height / 2, k); };
  ed.fit = function () {
    const r = svg.getBoundingClientRect();
    const bb = ed.mol.isEmpty() ? null : CD.molBox(ed.mol, ed.ctx || CD.prep(ed.mol));
    if (!bb) { ed.view = { tx: r.width / 2, ty: r.height / 2, s: 1 }; }
    else {
      const w = bb.x1 - bb.x0 + 3 * B, h = bb.y1 - bb.y0 + 3 * B;
      const s = Math.min(1.6, Math.max(0.25, Math.min(r.width / w, r.height / h)));
      ed.view = { s, tx: r.width / 2 - ((bb.x0 + bb.x1) / 2) * s, ty: r.height / 2 - ((bb.y0 + bb.y1) / 2) * s };
    }
    ed.applyView(); ed.drawHL(); ed.drawUI();
  };

  /* ---------- 찾기 ---------- */
  ed.hit = function (p) {
    const s = ed.view.s, m = ed.mol, cx = ed.ctx;
    const ra = Math.max(13 / s, 0.36 * B), rb = Math.max(8 / s, 0.2 * B);
    let best = null, bd = Infinity;
    for (const a of m.A.values()) {
      if (a.el === '*') continue;
      let d = Math.hypot(a.x - p.x, a.y - p.y);
      const L = cx && cx.lab.get(a.id);
      if (L && L.vis && p.x >= a.x + L.x0 - 2 && p.x <= a.x + L.x1 + 2 && p.y >= a.y + L.y0 - 2 && p.y <= a.y + L.y1 + 2) d = Math.min(d, ra * 0.5);
      if (d < ra && d < bd) { bd = d; best = { type: 'atom', id: a.id }; }
    }
    if (best) return best;
    for (const b of m.B.values()) {
      const A = m.A.get(b.a), C = m.A.get(b.b);
      if (!A || !C) continue;
      const d = G.segDist(p, A, C);
      if (d < rb && d < bd) { bd = d; best = { type: 'bond', id: b.id }; }
    }
    if (best || !cx || !cx.sch) return best;
    const mg = 4 / s, inB = b => p.x >= b.x0 - mg && p.x <= b.x1 + mg && p.y >= b.y0 - mg && p.y <= b.y1 + mg;
    for (const [id, blk] of cx.sch.texts) if (inB(blk.box)) return { type: 'text', id };
    for (const r of m.R.values()) {
      const d = G.segDist(p, { x: r.x1, y: r.y1 }, { x: r.x2, y: r.y2 });
      if (d < Math.max(rb, 0.18 * B) && d < bd) { bd = d; best = { type: 'arrow', id: r.id, part: ed.arrowSide(r, p) }; }
    }
    if (best) return best;
    for (const [id, o] of cx.sch.arrows) for (const k of ['top', 'bot']) if (o[k] && inB(o[k].box)) return { type: 'arrow', id, part: k, slot: true, onText: true };
    for (const r of m.R.values()) for (const k of ['top', 'bot']) if (inB(ed.slotBox(r, k))) return { type: 'arrow', id: r.id, part: k, slot: true };
    return null;
  };
  // 도구에 맞춘 찾기: 화살표 위·아래 빈 글 자리는 화살표·글 도구에서만 잡힌다
  ed.hitFor = function (p) {
    if (ed.tool === 'hand') return null;
    const h = ed.hit(p);
    return h && h.slot && !h.onText && ed.tool !== 'arrow' && ed.tool !== 'text' ? null : h;
  };
  // 화살표 글 자리 상자: 화살표 길이만큼 빈 칸 + 이미 쓴 글 상자
  ed.slotBox = function (r, k) {
    const s = CD.arrowSlot(r, k), h = 0.9 * B, o = ed.ctx && ed.ctx.sch.arrows.get(r.id), blk = o && o[k];
    let b;
    if (s.ax === 'c') {
      const x0 = Math.min(r.x1, r.x2), x1 = Math.max(r.x1, r.x2);
      b = s.ay === 'b' ? { x0, x1, y0: s.y - h, y1: s.y } : { x0, x1, y0: s.y, y1: s.y + h };
    } else {
      const y0 = Math.min(r.y1, r.y2), y1 = Math.max(r.y1, r.y2);
      b = s.ax === 'l' ? { x0: s.x, x1: s.x + 2 * h, y0, y1 } : { x0: s.x - 2 * h, x1: s.x, y0, y1 };
    }
    if (blk) b = { x0: Math.min(b.x0, blk.box.x0), y0: Math.min(b.y0, blk.box.y0), x1: Math.max(b.x1, blk.box.x1), y1: Math.max(b.y1, blk.box.y1) };
    return b;
  };
  // 점이 화살표의 위(top)·아래(bot) 어느 쪽인지 (세로 화살표는 오른쪽 = top)
  ed.arrowSide = function (r, p) {
    const dx = r.x2 - r.x1, dy = r.y2 - r.y1;
    if (Math.abs(dx) >= Math.abs(dy)) return p.y < r.y1 + ((p.x - r.x1) * dy) / dx ? 'top' : 'bot';
    return p.x > r.x1 + ((p.y - r.y1) * dx) / dy ? 'top' : 'bot';
  };
  ed.near = (p, ex, k) => CD.atomNear(ed.mol, p, ex, k);
  ed.ringAt = function (p) {
    let best = null;
    for (const r of ed.ctx ? ed.ctx.rings : []) if (G.inPoly(p, r.pts) && (!best || r.ids.length < best.ids.length)) best = r;
    return best;
  };

  /* ---------- 되돌리기 ---------- */
  ed.snap = function () {
    ed.hist.push(JSON.stringify(ed.mol));
    if (ed.hist.length > 300) ed.hist.shift();
    ed.fut.length = 0;
    ed.snaps++; // 기록은 300 에서 멈추므로 '방금 바꿨나' 는 이 수로 본다
  };
  function restore(json) { ed.mol = CD.Mol.from(JSON.parse(json)); ed.clearSel(); ed.hover = null; }
  ed.undo = function () { if (!ed.hist.length) return; ed.lastClick = null; ed.fut.push(JSON.stringify(ed.mol)); restore(ed.hist.pop()); ed.changed(); };
  ed.redo = function () { if (!ed.fut.length) return; ed.lastClick = null; ed.hist.push(JSON.stringify(ed.mol)); restore(ed.fut.pop()); ed.changed(); };
  ed.load = function (mol) { ed.snap(); ed.mol = mol; ed.clearSel(); ed.changed(); ed.fit(); };

  /* ---------- 그리기 ---------- */
  ed.render = function () {
    ed.ctx = CD.prep(ed.mol);
    gM.innerHTML = CD.drawMol(ed.mol, ed.ctx);
    ed.drawHL(); ed.drawUI();
  };
  ed.changed = function () { pruneSel(); ed.render(); if (ed.onChange) ed.onChange(); };
  ed.selChanged = function () { ed.drawHL(); ed.drawUI(); if (ed.onSel) ed.onSel(); };

  ed.drawHL = function () {
    const m = ed.mol, s = ed.view.s;
    let h = '';
    for (const id of ed.sel.bonds) {
      const b = m.B.get(id); if (!b) continue;
      const A = m.A.get(b.a), C = m.A.get(b.b);
      h += `<line x1="${f(A.x)}" y1="${f(A.y)}" x2="${f(C.x)}" y2="${f(C.y)}" stroke="${SEL}" stroke-width="${0.32 * B}" stroke-linecap="round"/>`;
    }
    for (const id of ed.sel.atoms) {
      const a = m.A.get(id); if (!a) continue;
      h += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${0.3 * B}" fill="${SEL}"/>`;
    }
    const sch = ed.ctx && ed.ctx.sch;
    const arrowHL = (r, c) => `<line x1="${f(r.x1)}" y1="${f(r.y1)}" x2="${f(r.x2)}" y2="${f(r.y2)}" stroke="${c}" stroke-width="${0.34 * B}" stroke-linecap="round"/>`;
    const boxHL = (b, c, extra) => b ? `<rect x="${f(b.x0 - 3)}" y="${f(b.y0 - 2)}" width="${f(b.x1 - b.x0 + 6)}" height="${f(b.y1 - b.y0 + 4)}" rx="3" fill="${c}" ${extra || ''}/>` : '';
    const textBox = id => sch && sch.texts.get(id) && sch.texts.get(id).box;
    for (const id of ed.sel.arrows) {
      const r = m.R.get(id), o = sch && sch.arrows.get(id);
      if (!r) continue;
      h += arrowHL(r, SEL);
      if (o) h += boxHL(o.top && o.top.box, SEL) + boxHL(o.bot && o.bot.box, SEL);
    }
    for (const id of ed.sel.texts) h += boxHL(textBox(id), SEL);
    const hv = ed.hover;
    if (hv && !(ed.drag && ed.drag.moved)) {
      if (hv.type === 'atom') {
        const a = m.A.get(hv.id);
        if (a) h += `<circle cx="${f(a.x)}" cy="${f(a.y)}" r="${0.32 * B}" fill="rgba(29,78,216,.08)" stroke="${HOV}" stroke-width="${f(1.2 / s)}"/>`;
      } else if (hv.type === 'text') {
        h += boxHL(textBox(hv.id), 'rgba(29,78,216,.08)', `stroke="${HOV}" stroke-width="${f(1.2 / s)}"`);
      } else if (hv.type === 'arrow') {
        const r = m.R.get(hv.id);
        // 화살표·글 도구는 위·아래 글 자리를 점선 상자로 (누르면 거기에 쓴다)
        if (r && hv.slot && (ed.tool === 'arrow' || ed.tool === 'text')) {
          h += boxHL(ed.slotBox(r, hv.part), 'rgba(29,78,216,.05)', `stroke="${HOV}" stroke-width="${f(1.2 / s)}" stroke-dasharray="${f(4 / s)} ${f(3 / s)}"`);
        } else if (r) h += arrowHL(r, 'rgba(29,78,216,.18)');
      } else {
        const b = m.B.get(hv.id);
        if (b) {
          const A = m.A.get(b.a), C = m.A.get(b.b);
          h += `<line x1="${f(A.x)}" y1="${f(A.y)}" x2="${f(C.x)}" y2="${f(C.y)}" stroke="rgba(29,78,216,.22)" stroke-width="${0.3 * B}" stroke-linecap="round"/>`;
        }
      }
    }
    gH.innerHTML = h;
  };

  ed.drawUI = function () {
    const s = ed.view.s, P = ed.preview, w = f(1.4 / s), dash = `stroke-dasharray="${f(4 / s)} ${f(3 / s)}"`;
    let u = '';
    if (P) {
      if (P.line) { const [a, b] = P.line; u += `<line x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}" stroke="${HOV}" stroke-width="${f(2 / s)}" stroke-linecap="round" ${P.dash ? dash : ''}/>`; }
      if (P.poly) u += `<polyline points="${P.poly.map(q => f(q.x) + ',' + f(q.y)).join(' ')}" fill="none" stroke="${HOV}" stroke-width="${f(2 / s)}" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (P.ring) u += `<polygon points="${P.ring.map(q => f(q.x) + ',' + f(q.y)).join(' ')}" fill="rgba(29,78,216,.05)" stroke="${HOV}" stroke-width="${w}" ${dash}/>`;
      if (P.box) { const b = P.box; u += `<rect x="${f(b.x0)}" y="${f(b.y0)}" width="${f(b.x1 - b.x0)}" height="${f(b.y1 - b.y0)}" fill="rgba(29,78,216,.06)" stroke="${HOV}" stroke-width="${w}" ${dash}/>`; }
      if (P.text) u += `<text x="${f(P.text.x + 8 / s)}" y="${f(P.text.y - 8 / s)}" font-size="${f(13 / s)}" fill="${HOV}" font-family="'Pretendard Variable', Pretendard, sans-serif" font-weight="600">${CD.esc(P.text.t)}</text>`;
    }
    ed.rotH = null;
    const sp = ed.selPts();
    if (ed.tool === 'select' && sp.length >= 2 && !(ed.drag && ed.drag.moved)) {
      const bb = ptsBox(sp), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
      const top = bb.y0 - 0.45 * B, hy = top - 22 / s;
      ed.rotH = { x: cx, y: hy, c: { x: cx, y: cy } };
      u += `<line x1="${f(cx)}" y1="${f(top)}" x2="${f(cx)}" y2="${f(hy)}" stroke="${HOV}" stroke-width="${w}"/>`;
      u += `<circle cx="${f(cx)}" cy="${f(hy)}" r="${f(6 / s)}" fill="#fff" stroke="${HOV}" stroke-width="${f(1.6 / s)}"/>`;
    }
    gU.innerHTML = u;
  };

  /* ---------- 선택 ---------- */
  ed.selIds = function () {
    const s = new Set(ed.sel.atoms);
    for (const id of ed.sel.bonds) { const b = ed.mol.B.get(id); if (b) { s.add(b.a); s.add(b.b); } }
    for (const id of [...s]) { const a = ed.mol.A.get(id); if (!a || a.el === '*') s.delete(id); }
    return s;
  };
  // 고른 것의 점들 (원자 · 화살표 두 끝 · 글 기준점) — 돌리기·뒤집기·손잡이 위치에 쓴다
  ed.selPts = function () {
    const m = ed.mol, pts = [...ed.selIds()].map(id => m.A.get(id));
    for (const id of ed.sel.arrows) { const r = m.R.get(id); if (r) pts.push({ x: r.x1, y: r.y1 }, { x: r.x2, y: r.y2 }); }
    for (const id of ed.sel.texts) { const t = m.T.get(id); if (t) pts.push(t); }
    return pts;
  };
  function ptsBox(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of pts) { x0 = Math.min(x0, q.x); y0 = Math.min(y0, q.y); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
    return { x0, y0, x1, y1 };
  }
  ed.hasSel = () => !!(ed.sel.atoms.size || ed.sel.bonds.size || ed.sel.arrows.size || ed.sel.texts.size);
  ed.clearSel = () => { for (const k in ed.sel) ed.sel[k].clear(); };
  function pruneSel() {
    const m = ed.mol;
    for (const [k, M] of [['atoms', m.A], ['bonds', m.B], ['arrows', m.R], ['texts', m.T]]) for (const id of [...ed.sel[k]]) if (!M.has(id)) ed.sel[k].delete(id);
  }
  ed.selectAll = function () {
    ed.setTool('select');
    for (const a of ed.mol.A.values()) if (a.el !== '*') ed.sel.atoms.add(a.id);
    for (const b of ed.mol.B.values()) ed.sel.bonds.add(b.id);
    for (const id of ed.mol.R.keys()) ed.sel.arrows.add(id);
    for (const id of ed.mol.T.keys()) ed.sel.texts.add(id);
    ed.selChanged();
  };
  ed.eraseBond = function (id) {
    const m = ed.mol, b = m.B.get(id);
    if (!b) return;
    m.removeBond(id);
    for (const aid of [b.a, b.b]) {
      const a = m.A.get(aid);
      if (a && a.el === 'C' && !a.label && !a.chg && !m.bondsOf(aid).length) m.removeAtom(aid);
    }
    m.tidy();
  };
  // 지우기 하나 (원자 · 결합 · 화살표 · 글)
  ed.eraseObj = function (h) {
    const m = ed.mol;
    if (h.type === 'atom') m.removeAtom(h.id);
    else if (h.type === 'bond') ed.eraseBond(h.id);
    else if (h.type === 'arrow') m.R.delete(h.id);
    else if (h.type === 'text') m.T.delete(h.id);
    m.tidy();
  };
  ed.deleteSel = function () {
    if (!ed.hasSel()) return false;
    ed.snap();
    for (const id of ed.sel.bonds) ed.eraseBond(id);
    for (const id of ed.sel.atoms) ed.mol.removeAtom(id);
    for (const id of ed.sel.arrows) ed.mol.R.delete(id);
    for (const id of ed.sel.texts) ed.mol.T.delete(id);
    ed.mol.tidy();
    ed.clearSel();
    ed.changed();
    return true;
  };

  /* ---------- 복사 · 붙이기 · 틀 넣기 ---------- */
  function fragOf(ids, arrows, texts) {
    const m = ed.mol;
    ids = new Set(ids);
    for (const a of m.A.values()) if (a.el === '*' && a.ring && a.ring.every(r => ids.has(r))) ids.add(a.id);
    return {
      atoms: [...ids].map(id => JSON.parse(JSON.stringify(m.A.get(id)))),
      bonds: [...m.B.values()].filter(b => ids.has(b.a) && ids.has(b.b)).map(b => Object.assign({}, b)),
      arrows: [...(arrows || [])].map(id => Object.assign({}, m.R.get(id))),
      texts: [...(texts || [])].map(id => Object.assign({}, m.T.get(id)))
    };
  }
  ed.copy = function () {
    const ids = ed.selIds();
    if (!ids.size && !ed.sel.arrows.size && !ed.sel.texts.size) return false;
    ed.clip = fragOf(ids, ed.sel.arrows, ed.sel.texts);
    return true;
  };
  ed.insert = function (fr, at) {
    const FA = (fr && fr.arrows) || [], FT = (fr && fr.texts) || [];
    if (fr) fr = { atoms: fr.atoms || [], bonds: fr.bonds || [] };
    if (!fr || (!fr.atoms.length && !FA.length && !FT.length)) return;
    ed.snap();
    const m = ed.mol, map = new Map();
    const pts = fr.atoms.concat(FT, ...FA.map(r => [{ x: r.x1, y: r.y1 }, { x: r.x2, y: r.y2 }])), bb = ptsBox(pts);
    const t = at || { x: (bb.x0 + bb.x1) / 2 + B, y: (bb.y0 + bb.y1) / 2 + B };
    const dx = t.x - (bb.x0 + bb.x1) / 2, dy = t.y - (bb.y0 + bb.y1) / 2;
    for (const a of fr.atoms) map.set(a.id, m.addAtom(a.x + dx, a.y + dy, a.el, { chg: a.chg || 0, label: a.label || null }).id);
    for (const a of fr.atoms) if (a.ring) m.A.get(map.get(a.id)).ring = a.ring.map(r => map.get(r)).filter(Boolean);
    for (const b of fr.bonds) {
      const nb = m.addBond(map.get(b.a), map.get(b.b), b.order);
      if (nb) Object.assign(nb, { stereo: b.stereo || '', dative: !!b.dative, dpos: b.dpos || 0 });
    }
    ed.setTool('select');
    ed.clearSel(); // 새로 넣은 것만 고른 채로 (원본이 같이 끌려가지 않게)
    for (const v of map.values()) if (m.A.get(v).el !== '*') ed.sel.atoms.add(v);
    for (const b of m.B.values()) if (ed.sel.atoms.has(b.a) && ed.sel.atoms.has(b.b)) ed.sel.bonds.add(b.id);
    for (const r of FA) ed.sel.arrows.add(Object.assign(m.addArrow(r.x1 + dx, r.y1 + dy, r.x2 + dx, r.y2 + dy, r.kind), { top: r.top || '', bot: r.bot || '' }).id);
    for (const q of FT) ed.sel.texts.add(m.addText(q.x + dx, q.y + dy, q.text).id);
    ed.changed();
  };
  ed.paste = function (at) { if (ed.clip) ed.insert(ed.clip, at); };

  // 고른 것(없으면 전체)의 원자 · 화살표 끝 · 글 기준점에 같은 변환
  ed.eachPt = function (fn) {
    const m = ed.mol, all = !ed.hasSel();
    for (const id of all ? [...m.A.keys()].filter(k => m.A.get(k).el !== '*') : ed.selIds()) fn(m.A.get(id));
    for (const r of all ? m.R.values() : [...ed.sel.arrows].map(id => m.R.get(id))) {
      const p = { x: r.x1, y: r.y1 }, q = { x: r.x2, y: r.y2 };
      fn(p); fn(q);
      r.x1 = p.x; r.y1 = p.y; r.x2 = q.x; r.y2 = q.y;
    }
    for (const t of all ? m.T.values() : [...ed.sel.texts].map(id => m.T.get(id))) fn(t);
  };
  ed.flip = function (axis) {
    const pts = [];
    ed.eachPt(q => pts.push({ x: q.x, y: q.y }));
    if (!pts.length) return;
    ed.snap();
    const bb = ptsBox(pts), cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    ed.eachPt(q => { if (axis === 'h') q.x = 2 * cx - q.x; else q.y = 2 * cy - q.y; });
    ed.changed();
  };

  ed.setTool = function (t, elem) {
    ed.tool = t;
    if (elem !== undefined) ed.elem = elem;
    ed.preview = null;
    if (t !== 'select') ed.clearSel();
    svg.dataset.tool = ed.kind();
    ed.drawHL(); ed.drawUI();
    if (ed.onTool) ed.onTool();
    if (ed.onSel) ed.onSel();
  };

  /* ---------- 라벨 입력 ---------- */
  ed.openLabel = function (id) {
    const a = ed.mol.A.get(id);
    if (!a) return;
    const v = ed.view;
    inp.value = a.label || (a.el === 'C' ? '' : a.el);
    inp.dataset.id = id;
    inp.style.left = a.x * v.s + v.tx + 'px';
    inp.style.top = a.y * v.s + v.ty + 'px';
    inp.hidden = false;
    inp.focus();
    inp.select();
  };
  function closeLabel(commit) {
    if (inp.hidden) return;
    inp.hidden = true;
    const a = ed.mol.A.get(+inp.dataset.id);
    if (!commit || !a) return;
    const r = CD.resolveText(inp.value);
    if (r.el === a.el && r.label === a.label) return;
    ed.snap();
    a.el = r.el; a.label = r.label;
    ed.changed();
  }
  inp.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Enter') { closeLabel(true); e.preventDefault(); }
    else if (e.key === 'Escape') { closeLabel(false); e.preventDefault(); }
    e.stopPropagation();
  });
  inp.addEventListener('blur', () => closeLabel(true));

  /* ---------- 글 입력 (글 · 화살표 위/아래) — Enter 끝 · Shift+Enter 줄 바꿈 · Esc 취소 ---------- */
  let tref = null;
  function fitText() {
    const ls = tx.value.split('\n');
    tx.rows = Math.max(1, ls.length);
    tx.style.width = Math.max(120, Math.min(460, Math.max(...ls.map(l => CD.tw(l, 16))) + 30)) + 'px';
  }
  // ref = { type: 'text', id } · { type: 'text', id: null, x, y } (새 글) · { type: 'arrow', id, part: 'top' | 'bot' }
  ed.openText = function (ref) {
    const m = ed.mol, v = ed.view;
    let x, y, tf = 'translate(-50%, -50%)', val = '';
    if (ref.type === 'text') {
      const t = ref.id ? m.T.get(ref.id) : ref;
      if (!t) return;
      x = t.x; y = t.y; val = t.text || '';
    } else {
      const r = m.R.get(ref.id);
      if (!r) return;
      const s = CD.arrowSlot(r, ref.part);
      x = s.x; y = s.y; val = r[ref.part] || '';
      tf = s.ax === 'c' ? (s.ay === 'b' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)') : s.ax === 'l' ? 'translate(0, -50%)' : 'translate(-100%, -50%)';
    }
    if (!inp.hidden) closeLabel(true);
    tref = ref;
    tx.value = val;
    tx.style.left = x * v.s + v.tx + 'px';
    tx.style.top = y * v.s + v.ty + 'px';
    tx.style.transform = tf;
    tx.hidden = false;
    fitText();
    tx.focus();
    tx.select();
  };
  function closeText(commit) {
    if (tx.hidden) return;
    tx.hidden = true;
    const ref = tref, m = ed.mol, val = tx.value.replace(/\s+$/, '');
    tref = null;
    if (!commit || !ref) return;
    if (ref.type === 'text' && !ref.id) {
      if (!val) return;
      ed.snap(); m.addText(ref.x, ref.y, val); ed.changed();
    } else if (ref.type === 'text') {
      const t = m.T.get(ref.id);
      if (!t || t.text === val) return;
      ed.snap();
      if (val) t.text = val; else m.T.delete(t.id);
      ed.changed();
    } else {
      const r = m.R.get(ref.id);
      if (!r || (r[ref.part] || '') === val) return;
      ed.snap(); r[ref.part] = val; ed.changed();
    }
  }
  tx.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) { closeText(true); e.preventDefault(); }
    else if (e.key === 'Escape') { closeText(false); e.preventDefault(); }
    e.stopPropagation();
  });
  tx.addEventListener('input', fitText);
  tx.addEventListener('blur', () => closeText(true));
  // 두 번 클릭·글 도구로 고칠 것 열기: 원자 이름표 · 글 · 화살표 위/아래
  ed.openEditFor = function (h, p) {
    if (h && h.type === 'atom') ed.openLabel(h.id);
    else if (h && h.type === 'text') ed.openText({ type: 'text', id: h.id });
    else if (h && h.type === 'arrow') ed.openText({ type: 'arrow', id: h.id, part: h.part || ed.arrowSide(ed.mol.R.get(h.id), p) });
    else return false;
    return true;
  };

  /* ---------- 마우스 ---------- */
  let pan = null, space = false;
  svg.addEventListener('pointerdown', e => {
    // 입력칸이 열려 있으면 이 클릭은 입력 끝내기만 (새 화살표·결합이 덤으로 생기지 않게)
    const editing = !inp.hidden || !tx.hidden;
    if (!inp.hidden) closeLabel(true);
    if (!tx.hidden) closeText(true);
    // 화면 이동: 손 도구 · Space+끌기 · 가운데(휠) 단추 끌기
    const hand = space || ed.tool === 'hand';
    if (editing && e.button === 0 && !hand) { ed.lastClick = null; return; }
    if (e.button === 1 || (e.button === 0 && hand)) {
      pan = { x: e.clientX, y: e.clientY, tx: ed.view.tx, ty: ed.view.ty };
      ed.lastClick = null;
      svg.classList.add('panning');
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
      return;
    }
    if (e.button !== 0) return;
    svg.setPointerCapture(e.pointerId);
    const p = ed.pt(e), h = ed.hitFor(p), lc = ed.lastClick;
    // 같은 자리 두 번 클릭 → 이름표·글 입력 (첫 클릭이 바꾼 것은 되돌림), 빈 곳이면 새 원자에 이름표
    // 결합 위와 지우개는 빼고 — 그냥 두 번 누른 것(차수 두 번 · 두 번 지우기), 원자가 새로 생기지 않게
    if (lc && !lc.bond && ed.tool !== 'erase' && performance.now() - lc.t < 380 && Math.hypot(p.x - lc.p.x, p.y - lc.p.y) < 8 / ed.view.s) {
      ed.lastClick = null;
      if (lc.n !== null && ed.snaps === lc.n) restore(ed.hist.pop());
      ed.render();
      let t = lc.id && ed.mol.A.has(lc.id) ? { type: 'atom', id: lc.id } : ed.hit(lc.p);
      ed.drag = null;
      if (!t) { ed.snap(); t = { type: 'atom', id: ed.mol.addAtom(lc.p.x, lc.p.y).id }; }
      ed.changed();
      ed.openEditFor(t, lc.p);
      return;
    }
    ed.drag = { p0: p, c0: { x: e.clientX, y: e.clientY }, h, moved: false, shift: e.shiftKey, alt: e.altKey };
    const T = CD.tools[ed.kind()];
    if (T && T.down) T.down(ed.drag, p, e);
  });
  svg.addEventListener('pointermove', e => {
    const p = ed.pt(e);
    ed.mouse = p;
    if (pan) { ed.view.tx = pan.tx + e.clientX - pan.x; ed.view.ty = pan.ty + e.clientY - pan.y; ed.applyView(); return; }
    const d = ed.drag, T = CD.tools[ed.kind()];
    if (!d) {
      const h = ed.hitFor(p);
      if (!same(h, ed.hover)) { ed.hover = h; ed.drawHL(); }
      if (T && T.hover) T.hover(p, h);
      return;
    }
    if (!d.moved && Math.hypot(e.clientX - d.c0.x, e.clientY - d.c0.y) > 4) d.moved = true;
    d.alt = e.altKey; d.shift = e.shiftKey;
    if (T && T.move) T.move(d, p, e);
  });
  svg.addEventListener('pointerup', e => {
    if (pan) { pan = null; svg.classList.remove('panning'); return; }
    const d = ed.drag;
    if (!d) return;
    const p = ed.pt(e), T = CD.tools[ed.kind()], n0 = ed.snaps;
    if (T && T.up) T.up(d, p, e);
    ed.drag = null;
    ed.preview = null;
    if (!d.moved) {
      const t = ed.hitFor(d.p0);
      ed.lastClick = { t: performance.now(), p: d.p0, id: t && t.type === 'atom' ? t.id : null, n: ed.snaps > n0 ? ed.snaps : null, bond: !!(d.h && d.h.type === 'bond') };
    } else ed.lastClick = null;
    ed.hover = ed.hitFor(p);
    ed.drawHL(); ed.drawUI();
  });
  svg.addEventListener('pointercancel', () => { pan = null; svg.classList.remove('panning'); ed.drag = null; ed.preview = null; ed.drawUI(); });
  svg.addEventListener('pointerleave', () => { if (ed.drag || pan) return; ed.hover = null; ed.preview = null; ed.mouse = null; ed.drawHL(); ed.drawUI(); });
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const r = svg.getBoundingClientRect();
    ed.zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
  }, { passive: false });
  svg.addEventListener('contextmenu', e => e.preventDefault());
  // 그림판 클릭이 방금 연 이름표 칸의 포커스를 빼앗지 않게
  svg.addEventListener('mousedown', e => e.preventDefault());
  // 그림판 밖을 누르면 두 번 클릭으로 치지 않는다
  document.addEventListener('pointerdown', e => { if (!svg.contains(e.target)) ed.lastClick = null; }, true);

  /* ---------- 키보드 ---------- */
  const HOT = { c: 'C', n: 'N', o: 'O', s: 'S', p: 'P', f: 'F', i: 'I', h: 'H', b: 'B', l: 'Cl', r: 'Br' };
  // 글자 글쇠: 한글 입력 상태면 key 가 'Process'·'ㅜ' 로 오므로 자판 위치(code)로 읽는다
  const letter = e => (/^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : /^Key[A-Z]$/.test(e.code || '') ? e.code[3].toLowerCase() : '');
  window.addEventListener('keydown', e => {
    const tg = e.target;
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    if (ctrl) {
      const kk = letter(e);
      if (kk === 'z') { if (e.shiftKey) ed.redo(); else ed.undo(); }
      else if (kk === 'y') ed.redo();
      else if (kk === 'a') ed.selectAll();
      else if (kk === 'c') { if (!ed.copy()) return; }
      else if (kk === 'x') { if (ed.copy()) ed.deleteSel(); }
      else if (kk === 'v') ed.paste(ed.mouse);
      else if (kk === 's') { if (CD.app) CD.app.save(); }
      else return;
      e.preventDefault();
      return;
    }
    if (k === ' ') { space = true; svg.classList.add('pan'); e.preventDefault(); return; }
    if (k === 'Escape') { ed.drag = null; ed.preview = null; ed.clearSel(); ed.selChanged(); return; }
    if (k === 'Delete' || k === 'Backspace') {
      if (ed.hasSel()) ed.deleteSel();
      else if (ed.hover) {
        ed.snap();
        ed.eraseObj(ed.hover);
        ed.hover = null;
        ed.changed();
      }
      e.preventDefault();
      return;
    }
    const h = ed.hover;
    if (!h || e.altKey) return;
    if ((h.type === 'text' || h.type === 'arrow') && k === 'Enter') { ed.openEditFor(h, ed.mouse); e.preventDefault(); return; }
    if (h.type === 'atom') {
      const a = ed.mol.A.get(h.id);
      if (!a) return;
      const el = HOT[letter(e)];
      if (el) { ed.snap(); a.el = el; a.label = null; ed.changed(); e.preventDefault(); }
      else if (k === '+' || k === '=') { ed.snap(); a.chg = Math.min(4, (a.chg || 0) + 1); ed.changed(); }
      else if (k === '-') { ed.snap(); a.chg = Math.max(-4, (a.chg || 0) - 1); ed.changed(); }
      else if (k === 'Enter') { ed.openLabel(a.id); e.preventDefault(); }
    } else if (h.type === 'bond' && '123'.includes(k)) {
      const b = ed.mol.B.get(h.id);
      if (!b) return;
      ed.snap();
      b.order = +k; b.stereo = ''; b.dative = false; b.dpos = 0;
      ed.changed();
    }
  });
  const spaceOff = () => { space = false; svg.classList.remove('pan'); };
  window.addEventListener('keyup', e => { if (e.key === ' ') spaceOff(); });
  window.addEventListener('blur', spaceOff); // Space 를 누른 채 다른 창으로 가도 화면 이동 상태가 남지 않게

  ed.init = function () {
    const r = svg.getBoundingClientRect();
    ed.view = { tx: r.width / 2, ty: r.height / 2, s: 1 };
    svg.dataset.tool = ed.kind();
    ed.applyView();
    ed.render();
  };
})();

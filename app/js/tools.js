/* 도구 동작: 선택 · 결합 · 사슬 · 고리 · 원자/작용기 · 전하 · η · 지우개 */
(function () {
  'use strict';
  const CD = window.CD, G = CD.geo, B = CD.BOND, PI = Math.PI;
  const ed = CD.ed;
  const T = (CD.tools = {});

  function setAtom(a, r) { a.el = r.el; a.label = r.label; }
  // 원자 도구의 값: '=Pr' 처럼 = 로 시작하면 원소 그대로 (주기율표에서 고른 것)
  CD.elemRes = () => (ed.elem[0] === '=' ? { el: ed.elem.slice(1), label: null } : CD.resolveText(ed.elem));

  // 빈 쪽 방향 (다른 원자와 겹치면 30°씩 돌려 봄)
  function bestAngle(a) {
    const base = CD.freeAngle(ed.mol, a.id);
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6]) {
      const t = base + (k * PI) / 6;
      if (!ed.near(G.at(a, t, B), a.id, 0.45)) return t;
    }
    return base;
  }

  // 끌기 끝점: 커서 옆 원자에 붙거나 15° 단위 (Alt = 자유 각도)
  function endPoint(d, base, p, fromId) {
    const tgt = ed.near(p, fromId, 0.35);
    if (tgt) return { end: { x: tgt.x, y: tgt.y }, tgt: tgt.id };
    let ang = Math.atan2(p.y - base.y, p.x - base.x);
    if (!d.alt) ang = G.snap(ang, PI / 12);
    const end = G.at(base, ang, B), t2 = ed.near(end, fromId, 0.2);
    return { end: t2 ? { x: t2.x, y: t2.y } : end, tgt: t2 ? t2.id : null };
  }

  // 결합 도구가 결합에 하는 일 (새 결합 / 기존 결합 클릭)
  function applyBond(bd, isNew, tool) {
    const t = tool || ed.tool;
    const plain = () => { bd.stereo = ''; bd.dative = false; };
    if (t === 'b1') {
      if (isNew) { bd.order = 1; return; }
      if (bd.stereo || bd.dative) { plain(); bd.order = 1; return; }
      bd.order = bd.order === 1 ? 2 : bd.order === 2 ? 3 : 1;
      bd.dpos = 0;
    } else if (t === 'b2') {
      if (!isNew && bd.order === 2 && !bd.stereo && !bd.dative) { bd.dpos = { 0: 1, 1: -1, '-1': 2, 2: 0 }[bd.dpos] || 0; return; }
      plain(); bd.order = 2; bd.dpos = 0;
    } else if (t === 'b3') { plain(); bd.order = 3; }
    else if (t === 'bw' || t === 'bh') {
      const st = t === 'bw' ? 'wedge' : 'hash';
      if (!isNew && bd.stereo === st) { const x = bd.a; bd.a = bd.b; bd.b = x; return; }
      bd.order = 1; bd.dative = false; bd.stereo = st;
    } else if (t === 'bd') {
      if (!isNew && bd.dative) { const x = bd.a; bd.a = bd.b; bd.b = x; return; }
      bd.order = 1; bd.stereo = ''; bd.dative = true;
    }
  }
  function finishBond(a1, a2, tool) {
    const ex = ed.mol.bondBetween(a1.id, a2.id);
    if (ex) applyBond(ex, false, tool); else applyBond(ed.mol.addBond(a1.id, a2.id), true, tool);
    ed.changed();
  }
  // 클릭 한 번 = 결합 하나 (원자에서 빈 쪽으로, 빈 곳이면 새로)
  function clickBond(d, tool, r) {
    const m = ed.mol;
    ed.snap();
    let a1, a2;
    if (d.from) {
      a1 = m.A.get(d.from);
      const q = G.at(a1, bestAngle(a1), B);
      a2 = ed.near(q, a1.id, 0.2) || m.addAtom(q.x, q.y);
    } else {
      a1 = m.addAtom(d.p0.x, d.p0.y);
      const q = G.at(a1, -PI / 6, B);
      a2 = m.addAtom(q.x, q.y);
    }
    if (r) setAtom(a2, r);
    finishBond(a1, a2, tool);
  }

  /* ---------- 결합 ---------- */
  T.bond = {
    down(d) {
      const h = d.h;
      if (h && h.type === 'bond') d.mode = 'bond';
      else { d.mode = 'draw'; d.from = h && h.type === 'atom' ? h.id : null; }
    },
    move(d, p) {
      if (d.mode !== 'draw' || !d.moved) return;
      const base = d.from ? ed.mol.A.get(d.from) : d.p0, r = endPoint(d, base, p, d.from);
      d.end = r.end; d.tgt = r.tgt;
      ed.preview = { line: [base, r.end] };
      ed.drawUI();
    },
    up(d) {
      const m = ed.mol;
      if (d.mode === 'bond') {
        if (d.moved) return;
        ed.snap();
        applyBond(m.B.get(d.h.id), false);
        ed.changed();
        return;
      }
      if (!d.moved) return clickBond(d);
      if (!d.end) return;
      const a1 = d.from ? m.A.get(d.from) : ed.near(d.p0, null, 0.2);
      if (a1 && d.tgt === a1.id) return;
      ed.snap();
      const s = a1 || m.addAtom(d.p0.x, d.p0.y);
      const e = d.tgt ? m.A.get(d.tgt) : m.addAtom(d.end.x, d.end.y);
      finishBond(s, e);
    }
  };

  /* ---------- 사슬 ---------- */
  function chainPts(base, p, fromId, alt) {
    let th = Math.atan2(p.y - base.y, p.x - base.x);
    if (!alt) th = G.snap(th, PI / 6);
    const step = B * Math.cos(PI / 6);
    const proj = (p.x - base.x) * Math.cos(th) + (p.y - base.y) * Math.sin(th);
    const n = Math.max(1, Math.min(40, Math.round(proj / step)));
    let z = 1;
    if (fromId) {
      const a = ed.mol.A.get(fromId), ns = ed.mol.nbrs(fromId);
      if (ns.length) {
        const sc = zz => Math.min(...ns.map(q => G.adiff(G.ang(a, q), th - (zz * PI) / 6)));
        if (sc(-1) > sc(1)) z = -1;
      }
    }
    const pts = [];
    let x = base.x, y = base.y;
    for (let k = 1; k <= n; k++) {
      const t = th + ((k % 2 ? -1 : 1) * z * PI) / 6;
      x += B * Math.cos(t); y += B * Math.sin(t);
      pts.push({ x, y });
    }
    return pts;
  }
  T.chain = {
    down(d) { d.from = d.h && d.h.type === 'atom' ? d.h.id : null; },
    move(d, p) {
      if (!d.moved) return;
      const base = d.from ? ed.mol.A.get(d.from) : d.p0;
      d.pts = chainPts(base, p, d.from, d.alt);
      ed.preview = { poly: [base].concat(d.pts), text: { x: p.x, y: p.y, t: String(d.pts.length) } };
      ed.drawUI();
    },
    up(d) {
      if (!d.moved || !d.pts) { if (!d.h || d.h.type === 'atom') clickBond(d, 'b1'); return; }
      const m = ed.mol;
      ed.snap();
      let prev = d.from ? m.A.get(d.from) : ed.near(d.p0, null, 0.2) || m.addAtom(d.p0.x, d.p0.y);
      for (const q of d.pts) {
        const a = ed.near(q, prev.id, 0.2) || m.addAtom(q.x, q.y);
        m.addBond(prev.id, a.id);
        prev = a;
      }
      ed.changed();
    }
  };

  /* ---------- 고리 ---------- */
  const RN = { r3: 3, r4: 4, r5: 5, r6: 6, r7: 7, r8: 8, rbz: 6, rcp: 5 };
  const ringTgt = h => (h && (h.type === 'atom' || h.type === 'bond') ? h : null);
  function placeRing(tool, tgt, p) {
    const m = ed.mol, n = RN[tool], { v } = CD.ringVerts(m, n, tgt, p);
    ed.snap();
    const used = new Set();
    const ids = v.map(q => {
      if (q.id) { used.add(q.id); return q.id; }
      let ex = null;
      for (const a of m.A.values()) if (a.el !== '*' && !used.has(a.id) && Math.hypot(a.x - q.x, a.y - q.y) < B * 0.25) { ex = a; break; }
      const id = ex ? ex.id : m.addAtom(q.x, q.y).id;
      used.add(id);
      return id;
    });
    const fresh = new Set();
    for (let k = 0; k < n; k++) {
      const a = ids[k], b = ids[(k + 1) % n];
      if (!m.bondBetween(a, b)) fresh.add(m.addBond(a, b, tool === 'rcp' ? 1.5 : 1));
    }
    if (tool === 'rbz') {
      const hasDbl = id => m.bondsOf(id).some(x => x.order === 2);
      for (let k = 0; k < n; k++) {
        const a = ids[k], b = ids[(k + 1) % n], bd = m.bondBetween(a, b);
        if (fresh.has(bd) && !hasDbl(a) && !hasDbl(b) && m.valSum(a) <= 3 && m.valSum(b) <= 3) bd.order = 2;
      }
    }
    ed.changed();
  }
  T.ring = {
    hover(p, h) { ed.preview = { ring: CD.ringVerts(ed.mol, RN[ed.tool], ringTgt(h), p).v }; ed.drawUI(); },
    up(d) { placeRing(ed.tool, ringTgt(d.h), d.p0); }
  };

  /* ---------- 원자 · 작용기 ----------
     원소: 원자 클릭 = 바꾸기 · 빈 곳 클릭 = 놓기
     작용기: 끝 탄소면 바꾸기, 그 밖의 원자(금속 등)면 빈 쪽에 붙이기 · 원자에서 끌기 = 붙이기 */
  T.atom = {
    down(d) { d.from = d.h && d.h.type === 'atom' ? d.h.id : null; },
    move(d, p) {
      if (!d.moved || !d.from) return;
      const base = ed.mol.A.get(d.from), r = endPoint(d, base, p, d.from);
      d.end = r.end; d.tgt = r.tgt;
      ed.preview = { line: [base, r.end] };
      ed.drawUI();
    },
    up(d) {
      const m = ed.mol, r = CD.elemRes();
      if (d.moved) {
        if (!d.from || !d.end) return;
        ed.snap();
        const a2 = d.tgt ? m.A.get(d.tgt) : m.addAtom(d.end.x, d.end.y);
        if (!d.tgt) setAtom(a2, r);
        m.addBond(d.from, a2.id);
        ed.changed();
        return;
      }
      if (d.h && d.h.type === 'bond') return;
      if (!d.from) { ed.snap(); setAtom(m.addAtom(d.p0.x, d.p0.y), r); ed.changed(); return; }
      const a = m.A.get(d.from);
      const plainEnd = a.el === 'C' && !a.label && m.nbrs(a.id).length <= 1;
      if (r.label && !plainEnd) return clickBond(d, 'b1', r);
      if (a.el === r.el && a.label === r.label) return;
      ed.snap();
      setAtom(a, r);
      ed.changed();
    }
  };

  /* ---------- 전하 ---------- */
  T.charge = {
    up(d) {
      if (d.moved || !d.h || d.h.type !== 'atom') return;
      const a = ed.mol.A.get(d.h.id);
      ed.snap();
      a.chg = Math.max(-4, Math.min(4, (a.chg || 0) + (ed.tool === 'chg+' ? 1 : -1)));
      ed.changed();
    }
  };

  /* ---------- η 결합: 고리 가운데 ↔ 원자 ---------- */
  const cen = ids => {
    let x = 0, y = 0;
    ids.forEach(id => { const a = ed.mol.A.get(id); x += a.x; y += a.y; });
    return { x: x / ids.length, y: y / ids.length };
  };
  const key = ids => ids.slice().sort((x, y) => x - y).join(',');
  T.eta = {
    down(d, p) {
      if (d.h && d.h.type === 'atom') { d.from = d.h.id; d.base = ed.mol.A.get(d.h.id); return; }
      const r = ed.ringAt(p);
      if (r) { d.ring = r.ids.slice(); d.base = cen(r.ids); }
    },
    move(d, p) {
      if (!d.base || !d.moved) return;
      let end = p;
      if (d.ring) { const t = ed.hit(p); if (t && t.type === 'atom' && !d.ring.includes(t.id)) end = ed.mol.A.get(t.id); }
      else { const r = ed.ringAt(p); if (r && !r.ids.includes(d.from)) end = cen(r.ids); }
      ed.preview = { line: [d.base, end], dash: true };
      ed.drawUI();
    },
    up(d, p) {
      const m = ed.mol;
      let ring = d.ring, aid = null, isNew = false;
      if (ring) {
        if (!d.moved) return;
        const t = ed.hit(p);
        if (t && t.type === 'atom') { if (ring.includes(t.id)) return; aid = t.id; } else isNew = true;
      } else if (d.from) {
        const r = ed.ringAt(p);
        if (!r || r.ids.includes(d.from)) return;
        ring = r.ids.slice();
        aid = d.from;
      } else return;
      ed.snap();
      if (isNew) aid = m.addAtom(p.x, p.y).id;
      let c = null;
      for (const a of m.A.values()) if (a.el === '*' && a.ring && key(a.ring) === key(ring)) { c = a; break; }
      if (!c) { const q = cen(ring); c = m.addAtom(q.x, q.y, '*', { ring }); }
      m.addBond(c.id, aid);
      ed.changed();
      if (isNew) ed.openLabel(aid);
    }
  };

  /* ---------- 지우개 ---------- */
  function eraseAt(d, h) {
    if (!h) return;
    if (!d.did) { ed.snap(); d.did = true; }
    ed.eraseObj(h);
    ed.changed();
  }
  T.erase = {
    down(d) { d.did = false; eraseAt(d, d.h); },
    move(d, p) { if (d.moved) eraseAt(d, ed.hitFor(p)); }
  };

  /* ---------- 선택 · 옮기기 · 돌리기 ---------- */
  // 옮기기·돌리기 대상: 고른 원자 · 화살표 두 끝 · 글 기준점 → [객체, x 키, y 키, 처음 x, 처음 y]
  function grab() {
    const m = ed.mol, out = [];
    for (const id of ed.selIds()) { const a = m.A.get(id); out.push([a, 'x', 'y', a.x, a.y]); }
    for (const id of ed.sel.arrows) { const r = m.R.get(id); if (r) out.push([r, 'x1', 'y1', r.x1, r.y1], [r, 'x2', 'y2', r.x2, r.y2]); }
    for (const id of ed.sel.texts) { const t = m.T.get(id); if (t) out.push([t, 'x', 'y', t.x, t.y]); }
    return out;
  }
  T.select = {
    down(d, p, e) {
      const S = ed.sel, h = d.h;
      if (ed.rotH && Math.hypot(p.x - ed.rotH.x, p.y - ed.rotH.y) < 10 / ed.view.s) {
        d.mode = 'rot'; d.c = ed.rotH.c; d.a0 = G.ang(d.c, p); d.orig = grab();
        return;
      }
      if (h) {
        const set = { atom: S.atoms, bond: S.bonds, arrow: S.arrows, text: S.texts }[h.type];
        if (e.shiftKey) { if (set.has(h.id)) set.delete(h.id); else set.add(h.id); d.mode = 'none'; ed.selChanged(); return; }
        if (!set.has(h.id)) { ed.clearSel(); set.add(h.id); ed.selChanged(); }
        d.mode = 'move';
        d.orig = grab();
        const one = ed.selIds();
        d.oneAtom = one.size === 1 && !S.arrows.size && !S.texts.size ? [...one][0] : null;
        return;
      }
      if (!e.shiftKey) { ed.clearSel(); ed.selChanged(); }
      d.mode = 'box';
    },
    move(d, p) {
      if (!d.moved) return;
      if (d.mode === 'move' || d.mode === 'rot') {
        if (!d.snapped) { ed.snap(); d.snapped = true; }
        if (d.mode === 'move') {
          const dx = p.x - d.p0.x, dy = p.y - d.p0.y;
          for (const [o, kx, ky, x, y] of d.orig) { o[kx] = x + dx; o[ky] = y + dy; }
        } else {
          let t = G.ang(d.c, p) - d.a0;
          if (!d.alt) t = G.snap(t, PI / 12);
          const cs = Math.cos(t), sn = Math.sin(t);
          for (const [o, kx, ky, x0, y0] of d.orig) {
            const x = x0 - d.c.x, y = y0 - d.c.y;
            o[kx] = d.c.x + x * cs - y * sn; o[ky] = d.c.y + x * sn + y * cs;
          }
          let deg = Math.round((t * 180) / PI) % 360;
          if (deg > 180) deg -= 360; else if (deg <= -180) deg += 360;
          ed.preview = { text: { x: p.x, y: p.y, t: deg + '°' } };
        }
        ed.render();
      } else if (d.mode === 'box') {
        d.box = { x0: Math.min(d.p0.x, p.x), y0: Math.min(d.p0.y, p.y), x1: Math.max(d.p0.x, p.x), y1: Math.max(d.p0.y, p.y) };
        ed.preview = { box: d.box };
        ed.drawUI();
      }
    },
    up(d) {
      if (d.mode === 'move' && d.moved) {
        if (d.oneAtom) {
          const id = d.oneAtom, a = ed.mol.A.get(id), t = ed.near(a, id, 0.3);
          if (t) { ed.mol.merge(t.id, id); ed.clearSel(); }
        }
        ed.changed();
      } else if (d.mode === 'rot' && d.moved) ed.changed();
      else if (d.mode === 'box' && d.box) {
        const b = d.box, S = ed.sel, m = ed.mol, inb = (x, y) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1;
        for (const a of m.A.values()) if (a.el !== '*' && inb(a.x, a.y)) S.atoms.add(a.id);
        for (const bd of m.B.values()) if (S.atoms.has(bd.a) && S.atoms.has(bd.b)) S.bonds.add(bd.id);
        for (const r of m.R.values()) if (inb(r.x1, r.y1) && inb(r.x2, r.y2)) S.arrows.add(r.id);
        for (const t of m.T.values()) if (inb(t.x, t.y)) S.texts.add(t.id);
        ed.selChanged();
      }
    }
  };

  /* ---------- 반응 화살표 ---------- */
  // 빈 곳 클릭 = 오른쪽으로 화살표 · 끌기 = 그 길이·방향(15°, Alt 자유) · 화살표 클릭 = 모양 바꾸기(→ ⇌ ⇒)
  // 끝을 끌면 늘이기·돌리기 · 위/아래 빈 자리 클릭 = 그 자리 글(시약 · 용매 · 온도)
  const KINDS = ['fwd', 'eq', 'retro'];
  function arrowEnd(o, p, alt) {
    let ang = Math.atan2(p.y - o.y, p.x - o.x);
    if (!alt) ang = G.snap(ang, PI / 12);
    return G.at(o, ang, Math.max(0.75 * B, Math.hypot(p.x - o.x, p.y - o.y)));
  }
  T.arrow = {
    down(d, p) {
      const h = d.h;
      d.mode = 'draw';
      if (!h || h.type !== 'arrow') return;
      if (h.slot) { d.mode = 'slot'; return; }
      const r = ed.mol.R.get(h.id), tol = Math.max(9 / ed.view.s, 0.25 * B);
      d.r = r;
      d.mode = Math.hypot(p.x - r.x2, p.y - r.y2) < tol ? 'end2' : Math.hypot(p.x - r.x1, p.y - r.y1) < tol ? 'end1' : 'kind';
    },
    move(d, p) {
      if (!d.moved) return;
      if (d.mode === 'draw') {
        d.end = arrowEnd(d.p0, p, d.alt);
        ed.preview = { line: [d.p0, d.end] };
        ed.drawUI();
      } else if (d.mode === 'end1' || d.mode === 'end2') {
        if (!d.snapped) { ed.snap(); d.snapped = true; }
        const r = d.r, two = d.mode === 'end2', e = arrowEnd(two ? { x: r.x1, y: r.y1 } : { x: r.x2, y: r.y2 }, p, d.alt);
        if (two) { r.x2 = e.x; r.y2 = e.y; } else { r.x1 = e.x; r.y1 = e.y; }
        ed.render();
      }
    },
    up(d) {
      const m = ed.mol;
      if (d.mode === 'slot') { if (!d.moved) ed.openEditFor(d.h, d.p0); return; }
      if (d.mode !== 'draw') {
        if (d.moved) { if (d.snapped) ed.changed(); return; }
        ed.snap();
        d.r.kind = KINDS[(KINDS.indexOf(d.r.kind) + 1) % KINDS.length];
        ed.changed();
        return;
      }
      if (d.moved && !d.end) return;
      ed.snap();
      const e = d.moved ? d.end : { x: d.p0.x + 3.5 * B, y: d.p0.y };
      m.addArrow(d.p0.x, d.p0.y, e.x, e.y);
      ed.changed();
    }
  };

  /* ---------- 글 ---------- */
  // 빈 곳 클릭 = 새 글 · 글·화살표 위/아래·원자 클릭 = 그것 고치기
  T.text = {
    up(d) {
      if (d.moved) return;
      const h = d.h;
      if (h && h.type !== 'bond' && ed.openEditFor(h, d.p0)) return;
      ed.openText({ type: 'text', id: null, x: d.p0.x, y: d.p0.y });
    }
  };
})();

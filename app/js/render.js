/* 구조식 그리기 (SVG 문자열) */
(function () {
  'use strict';
  const CD = window.CD, G = CD.geo, B = CD.BOND;
  const FONT = 'Arial, Helvetica, sans-serif';
  const ST = (CD.style = { lw: 1.6, fs: 21, ds: 0.18 * B, sh: 0.13 * B, ww: 0.17 * B, hs: 0.11 * B });
  const f = v => Math.round(v * 100) / 100;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  CD.esc = esc;

  const c2 = document.createElement('canvas').getContext('2d');
  const wc = new Map();
  function tw(s, size) {
    const k = size + '|' + s;
    let w = wc.get(k);
    if (w === undefined) { c2.font = size + 'px ' + FONT; w = c2.measureText(s).width; wc.set(k, w); }
    return w;
  }
  CD.tw = tw;
  CD.resetMeasure = () => wc.clear();

  const chgText = c => (Math.abs(c) > 1 ? Math.abs(c) : '') + (c > 0 ? '+' : '−');

  // 한 줄 라벨: units 표시 순서, hi = 원자 위치에 올 단위(그 기호의 가운데가 원자 중심)
  function row(units, hi) {
    const F = ST.fs, S = F * 0.7, parts = [];
    let x = 0, h0 = 0, h1 = 0;
    units.forEach((u, ui) => {
      const segs = u.t.match(/\d+|\D+/g) || [];
      segs.forEach((sg, si) => {
        const num = /^\d/.test(sg), fs = num ? S : F;
        if (ui === hi && si === 0 && !num) {
          const n = u.sym && sg.startsWith(u.sym) ? u.sym.length : sg.length;
          h0 = x; h1 = x + tw(sg.slice(0, n), F);
        }
        parts.push({ t: sg, x, y: num ? F * 0.22 : 0, fs });
        x += tw(sg, fs);
      });
    });
    const cx = (h0 + h1) / 2;
    parts.forEach(p => { p.x -= cx; });
    return { parts, hw: (h1 - h0) / 2, x0: -cx, x1: x - cx };
  }

  // 수소를 둘 쪽: r 오른쪽 · l 왼쪽 · d 아래 · u 위
  function hSide(angs, el, deg) {
    if (!deg) return CD.EL[el] && CD.EL[el].group >= 16 ? 'l' : 'r';
    const cand = { r: 0, l: Math.PI, d: Math.PI / 2, u: -Math.PI / 2 };
    let best = 'r', bestV = -1;
    for (const k of ['r', 'l', 'd', 'u']) {
      const m = Math.min(...angs.map(t => G.adiff(t, cand[k])));
      if (m >= Math.PI / 3 - 1e-6) return k;
      if (m > bestV) { bestV = m; best = k; }
    }
    return best;
  }

  // 원자 라벨 배치 (원자 중심 기준 상대 좌표), 안 보이면 null
  function layoutAtom(mol, a) {
    if (a.el === '*') return null;
    const ns = mol.nbrs(a.id).filter(Boolean);
    const angs = ns.map(n => G.ang(a, n));
    const F = ST.fs, BL = F * 0.36;
    let units, hi = 0, hU = null, side = null;
    if (a.label) {
      const p = CD.parseLabel(a.label);
      units = p.units.map(u => ({ t: u.t, sym: u.head }));
      hi = p.hi;
      const right = ns.length > 0 && angs.every(t => Math.cos(t) > 0.17);
      if (p.ok && units.length > 1 && (hi === 0 || hi === units.length - 1) && (hi === 0) === right) {
        units.reverse();
        hi = units.length - 1 - hi;
      }
    } else {
      if (a.el === 'C' && ns.length) {
        if (!a.chg) return null;
        const q = G.at({ x: 0, y: 0 }, CD.freeAngle(mol, a.id), B * 0.42);
        const ct = chgText(a.chg), fs = F * 0.7, w = tw(ct, fs);
        return { vis: false, hw: 0, hh: 0, x0: q.x - w / 2, x1: q.x + w / 2, y0: q.y - fs / 2, y1: q.y + fs / 2, parts: [{ t: ct, x: q.x - w / 2, y: q.y + fs * 0.36, fs }] };
      }
      units = [{ t: a.el, sym: a.el }];
      const h = mol.hCount(a);
      if (h) {
        hU = { t: 'H' + (h > 1 ? h : ''), sym: 'H' };
        side = hSide(angs, a.el, ns.length);
        if (side === 'r') units.push(hU);
        else if (side === 'l') { units.unshift(hU); hi = 1; }
      }
    }
    const r = row(units, hi);
    const parts = r.parts.map(p => ({ t: p.t, x: p.x, y: p.y + BL, fs: p.fs }));
    let y0 = -F * 0.5, y1 = F * 0.5, x1 = r.x1;
    if (hU && (side === 'u' || side === 'd')) {
      const hr = row([hU], 0), dy = side === 'd' ? F * 0.95 : -F * 0.95;
      hr.parts.forEach(p => parts.push({ t: p.t, x: p.x, y: p.y + BL + dy, fs: p.fs }));
      if (dy > 0) y1 += F * 0.95; else y0 -= F * 0.95;
    }
    if (a.chg) {
      const ct = chgText(a.chg), fs = F * 0.62;
      parts.push({ t: ct, x: r.x1 + 0.5, y: BL - F * 0.42, fs });
      x1 += tw(ct, fs) + 0.5;
    }
    return { vis: true, parts, hw: r.hw + 1.5, hh: F * 0.36 + 2.5, x0: r.x0, x1, y0, y1 };
  }

  // 라벨 상자에서 결합을 자를 거리
  function clip(L, ux, uy) {
    if (!L || !L.vis) return 0;
    const ax = Math.abs(ux), ay = Math.abs(uy);
    return Math.min(ax > 1e-6 ? L.hw / ax : 1e9, ay > 1e-6 ? L.hh / ay : 1e9);
  }

  // 그리기 전 준비: 라벨 배치 · 고리
  CD.prep = function (mol) {
    mol.updateCentroids();
    const lab = new Map();
    for (const a of mol.A.values()) { const L = layoutAtom(mol, a); if (L) lab.set(a.id, L); }
    const rings = mol.rings().map(ids => {
      const pts = ids.map(id => mol.A.get(id));
      let x = 0, y = 0;
      pts.forEach(q => { x += q.x; y += q.y; });
      const bonds = ids.map((id, i) => mol.bondBetween(id, ids[(i + 1) % ids.length]));
      return { ids, pts, c: { x: x / ids.length, y: y / ids.length }, bonds, ndbl: bonds.filter(b => b.order === 2).length, arom: bonds.every(b => b.order === 1.5) };
    });
    const ringOf = new Map();
    for (const r of rings) for (const bd of r.bonds) {
      const cur = ringOf.get(bd.id);
      if (!cur || r.ndbl > cur.ndbl || (r.ndbl === cur.ndbl && r.ids.length < cur.ids.length)) ringOf.set(bd.id, r);
    }
    return { lab, rings, ringOf, sch: prepScheme(mol) };
  };

  /* ---------- 반응식: 화살표 · 글 ---------- */
  const TS = (ST.ts = 18), GAP = 6;
  // 화학식처럼: 글자·닫는 괄호 바로 뒤 숫자만 아래 첨자 (Et2O · CH2Cl2 · THF-d8 / 2 h · −78 °C · 2.5 M 은 그대로)
  function rich(line, fs) {
    const out = [], re = /\d+/g;
    let last = 0, m;
    while ((m = re.exec(line))) {
      if (!/[A-Za-z)\]]/.test(line[m.index - 1] || '')) continue;
      if (m.index > last) out.push({ t: line.slice(last, m.index), sub: false });
      out.push({ t: m[0], sub: true });
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push({ t: line.slice(last), sub: false });
    let x = 0;
    for (const p of out) { p.fs = p.sub ? fs * 0.7 : fs; p.x = x; x += tw(p.t, p.fs); }
    return { parts: out, w: x };
  }
  // 여러 줄 글: (x, y) 기준, ax 가로(c 가운데 · l 왼쪽 맞춤 · r 오른쪽 맞춤), ay 세로(t 위 · b 아래 · c 가운데)
  function block(text, fs, x, y, ax, ay) {
    const rows = String(text).split('\n').map(l => rich(l, fs)), lh = fs * 1.25;
    const W = Math.max(0, ...rows.map(r => r.w)), H = rows.length * lh;
    const top = ay === 't' ? y : ay === 'b' ? y - H : y - H / 2;
    const left = ax === 'l' ? x : ax === 'r' ? x - W : x - W / 2;
    const parts = [];
    rows.forEach((r, i) => {
      const lx = ax === 'l' ? left : ax === 'r' ? left + W - r.w : left + (W - r.w) / 2, base = top + i * lh + fs * 0.98;
      for (const p of r.parts) parts.push({ t: p.t, x: lx + p.x, y: base + (p.sub ? fs * 0.22 : 0), fs: p.fs });
    });
    return { parts, box: { x0: left, y0: top, x1: left + W, y1: top + H } };
  }
  CD.textBlock = block;
  // 화살표 글 자리: 가로에 가까우면 위(top)·아래(bot), 세로에 가까우면 오른쪽(top)·왼쪽(bot)
  CD.arrowSlot = function (r, which) {
    const dx = r.x2 - r.x1, dy = r.y2 - r.y1, mx = (r.x1 + r.x2) / 2, my = (r.y1 + r.y2) / 2;
    const g = GAP + (r.kind === 'fwd' ? 0 : 3);
    if (Math.abs(dx) >= Math.abs(dy)) return which === 'top' ? { x: mx, y: my - g, ax: 'c', ay: 'b' } : { x: mx, y: my + g, ax: 'c', ay: 't' };
    return which === 'top' ? { x: mx + g, y: my, ax: 'l', ay: 'c' } : { x: mx - g, y: my, ax: 'r', ay: 'c' };
  };
  function prepScheme(mol) {
    const arrows = new Map(), texts = new Map();
    for (const r of mol.R.values()) {
      const o = {}, dx = r.x2 - r.x1, dy = r.y2 - r.y1;
      for (const k of ['top', 'bot']) {
        if (!r[k]) { o[k] = null; continue; }
        const s = CD.arrowSlot(r, k), sg = k === 'top' ? 1 : -1;
        let blk = block(r[k], TS, s.x, s.y, s.ax, s.ay);
        // 기운 화살표: 글 상자 모서리가 선에 닿지 않게 기운 만큼 더 띄움
        if (s.ax === 'c' && dy) blk = block(r[k], TS, s.x, s.y - sg * ((blk.box.x1 - blk.box.x0) / 2) * Math.abs(dy / dx), s.ax, s.ay);
        else if (s.ax !== 'c' && dx) blk = block(r[k], TS, s.x + sg * ((blk.box.y1 - blk.box.y0) / 2) * Math.abs(dx / dy), s.y, s.ax, s.ay);
        o[k] = blk;
      }
      arrows.set(r.id, o);
    }
    for (const t of mol.T.values()) if (t.text) texts.set(t.id, block(t.text, ST.fs, t.x, t.y, 'c', 'c'));
    return { arrows, texts };
  }
  // 화살 모양: fwd → (채운 촉) · eq ⇌ (반쪽 촉 둘) · retro ⇒ (두 줄 + 열린 촉)
  function arrowSvg(r) {
    const dx = r.x2 - r.x1, dy = r.y2 - r.y1, L = Math.hypot(dx, dy);
    if (L < 1) return '';
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux, hl = 0.3 * B, hw = 0.11 * B;
    const P = (x, y) => f(x) + ',' + f(y);
    const tri = (pts) => `<polygon points="${pts.map(q => P(q[0], q[1])).join(' ')}" fill="#000" stroke="none"/>`;
    if (r.kind === 'eq') {
      const o = 0.075 * B;
      const ax1 = r.x1 - nx * o, ay1 = r.y1 - ny * o, ax2 = r.x2 - nx * o, ay2 = r.y2 - ny * o;
      const bx1 = r.x2 + nx * o, by1 = r.y2 + ny * o, bx2 = r.x1 + nx * o, by2 = r.y1 + ny * o;
      return ln(ax1, ay1, ax2 - ux * hl * 0.6, ay2 - uy * hl * 0.6) + tri([[ax2, ay2], [ax2 - ux * hl - nx * hw * 1.3, ay2 - uy * hl - ny * hw * 1.3], [ax2 - ux * hl, ay2 - uy * hl]]) +
        ln(bx1, by1, bx2 + ux * hl * 0.6, by2 + uy * hl * 0.6) + tri([[bx2, by2], [bx2 + ux * hl + nx * hw * 1.3, by2 + uy * hl + ny * hw * 1.3], [bx2 + ux * hl, by2 + uy * hl]]);
    }
    if (r.kind === 'retro') {
      const o = 0.07 * B, w = hw * 1.6, back = hl * 0.95, cut = back * (o / w);
      return ln(r.x1 + nx * o, r.y1 + ny * o, r.x2 - ux * cut + nx * o, r.y2 - uy * cut + ny * o) +
        ln(r.x1 - nx * o, r.y1 - ny * o, r.x2 - ux * cut - nx * o, r.y2 - uy * cut - ny * o) +
        `<polyline points="${P(r.x2 - ux * back + nx * w, r.y2 - uy * back + ny * w)} ${P(r.x2, r.y2)} ${P(r.x2 - ux * back - nx * w, r.y2 - uy * back - ny * w)}"/>`;
    }
    return ln(r.x1, r.y1, r.x2 - ux * hl * 0.6, r.y2 - uy * hl * 0.6) +
      tri([[r.x2, r.y2], [r.x2 - ux * hl + nx * hw, r.y2 - uy * hl + ny * hw], [r.x2 - ux * hl - nx * hw, r.y2 - uy * hl - ny * hw]]);
  }
  // 띄어쓰기는 줄 안 띄움(NBSP)으로: SVG 가 조각 앞뒤 빈칸을 지워 글자가 밀리는 것을 막는다
  const textSvg = blk => blk.parts.map(p => `<text x="${f(p.x)}" y="${f(p.y)}" font-size="${f(p.fs)}">${esc(p.t).replace(/ /g, ' ')}</text>`).join('');
  function drawScheme(mol, cx) {
    if (!mol.R.size && !mol.T.size) return '';
    let s = `<g stroke="#000" stroke-width="${ST.lw}" stroke-linecap="round" stroke-linejoin="round" fill="none">`;
    for (const r of mol.R.values()) s += arrowSvg(r);
    s += `</g><g fill="#000" stroke="none" font-family="${FONT}">`;
    for (const o of cx.sch.arrows.values()) { if (o.top) s += textSvg(o.top); if (o.bot) s += textSvg(o.bot); }
    for (const blk of cx.sch.texts.values()) s += textSvg(blk);
    return s + '</g>';
  }

  // 이중 결합 둘째 줄 위치: +1/-1 한쪽, 0 가운데
  function dblSide(mol, bd, cx) {
    if (bd.dpos === 2) return 0;
    if (bd.dpos === 1 || bd.dpos === -1) return bd.dpos;
    const A = mol.A.get(bd.a), C = mol.A.get(bd.b);
    const nx = -(C.y - A.y), ny = C.x - A.x;
    const sd = q => Math.sign((q.x - A.x) * nx + (q.y - A.y) * ny);
    const r = cx.ringOf.get(bd.id);
    if (r) return sd(r.c) || 1;
    const na = mol.nbrs(A.id).filter(q => q.id !== C.id && q.el !== '*');
    const nb = mol.nbrs(C.id).filter(q => q.id !== A.id && q.el !== '*');
    if (!na.length || !nb.length) {
      const term = !na.length ? A : C, oth = !na.length ? nb : na;
      const L = cx.lab.get(term.id);
      if ((L && L.vis) || oth.length !== 1) return 0;
      return sd(oth[0]) || 1;
    }
    let s = 0;
    for (const q of na.concat(nb)) s += sd(q);
    return s > 0 ? 1 : s < 0 ? -1 : sd(na[0]) || 1;
  }

  function ln(x1, y1, x2, y2, w, extra) {
    return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"${w ? ` stroke-width="${f(w)}"` : ''}${extra || ''}/>`;
  }

  function bondSvg(mol, bd, cx) {
    const A = mol.A.get(bd.a), C = mol.A.get(bd.b);
    if (!A || !C) return '';
    const dx = C.x - A.x, dy = C.y - A.y, L = Math.hypot(dx, dy);
    if (L < 1) return '';
    const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
    const LA = cx.lab.get(A.id), LC = cx.lab.get(C.id);
    const t1 = clip(LA, ux, uy), t2 = clip(LC, -ux, -uy);
    if (t1 + t2 > L - 2) return '';
    const sx = A.x + ux * t1, sy = A.y + uy * t1, ex = C.x - ux * t2, ey = C.y - uy * t2;
    if (A.el === '*' || C.el === '*') return ln(sx, sy, ex, ey);
    if (bd.dative) {
      const ah = 0.24 * B, aw = 0.085 * B, bx = ex - ux * ah, by = ey - uy * ah;
      return ln(sx, sy, bx, by) + `<polygon points="${f(ex)},${f(ey)} ${f(bx + nx * aw)},${f(by + ny * aw)} ${f(bx - nx * aw)},${f(by - ny * aw)}" fill="#000" stroke="none"/>`;
    }
    const w = ST.ww / 2;
    if (bd.stereo === 'wedge') {
      return `<polygon points="${f(sx)},${f(sy)} ${f(ex + nx * w)},${f(ey + ny * w)} ${f(ex - nx * w)},${f(ey - ny * w)}" fill="#000" stroke-width="0.8" stroke-linejoin="round"/>`;
    }
    if (bd.stereo === 'hash') {
      const len = Math.hypot(ex - sx, ey - sy), n = Math.max(3, Math.round(len / ST.hs));
      let s = '';
      for (let i = 0; i <= n; i++) {
        const t = i / n, px = sx + (ex - sx) * t, py = sy + (ey - sy) * t, hw = Math.max(0.7, w * t);
        s += ln(px + nx * hw, py + ny * hw, px - nx * hw, py - ny * hw, ST.lw * 0.8);
      }
      return s;
    }
    if (bd.order === 3) {
      const o = ST.ds;
      return ln(sx, sy, ex, ey) + ln(sx + nx * o, sy + ny * o, ex + nx * o, ey + ny * o) + ln(sx - nx * o, sy - ny * o, ex - nx * o, ey - ny * o);
    }
    const arRing = cx.ringOf.get(bd.id);
    if (bd.order === 2 || (bd.order === 1.5 && !(arRing && arRing.arom))) {
      const side = dblSide(mol, bd, cx);
      if (side === 0 && bd.order === 2) {
        const o = ST.ds / 2;
        return ln(sx + nx * o, sy + ny * o, ex + nx * o, ey + ny * o) + ln(sx - nx * o, sy - ny * o, ex - nx * o, ey - ny * o);
      }
      const o = ST.ds * (side || 1);
      const s1 = LA && LA.vis ? t1 : ST.sh, s2 = LC && LC.vis ? t2 : ST.sh;
      if (s1 + s2 > L - 2) return ln(sx, sy, ex, ey);
      const dash = bd.order === 1.5 ? ' stroke-dasharray="3 3"' : '';
      return ln(sx, sy, ex, ey) + ln(A.x + ux * s1 + nx * o, A.y + uy * s1 + ny * o, C.x - ux * s2 + nx * o, C.y - uy * s2 + ny * o, 0, dash);
    }
    return ln(sx, sy, ex, ey);
  }

  CD.drawMol = function (mol, cx) {
    cx = cx || CD.prep(mol);
    let s = `<g stroke="#000" stroke-width="${ST.lw}" stroke-linecap="round" fill="none">`;
    for (const bd of mol.B.values()) s += bondSvg(mol, bd, cx);
    for (const r of cx.rings) {
      if (!r.arom) continue;
      let ap = 0;
      r.pts.forEach((q, i) => {
        const q2 = r.pts[(i + 1) % r.pts.length];
        ap += Math.hypot((q.x + q2.x) / 2 - r.c.x, (q.y + q2.y) / 2 - r.c.y);
      });
      s += `<circle cx="${f(r.c.x)}" cy="${f(r.c.y)}" r="${f((ap / r.pts.length) * 0.62)}"/>`;
    }
    s += `</g><g fill="#000" stroke="none" font-family="${FONT}">`;
    for (const [id, L] of cx.lab) {
      const a = mol.A.get(id);
      for (const p of L.parts) s += `<text x="${f(a.x + p.x)}" y="${f(a.y + p.y)}" font-size="${f(p.fs)}">${esc(p.t)}</text>`;
    }
    return s + '</g>' + drawScheme(mol, cx);
  };

  // 라벨·화살표·글까지 포함한 외곽 (ids 있으면 그 원자만)
  CD.molBox = function (mol, cx, ids) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const add = (x, y) => { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; };
    const addBox = b => { if (b) { add(b.x0, b.y0); add(b.x1, b.y1); } };
    for (const a of mol.A.values()) {
      if (ids && !ids.has(a.id)) continue;
      add(a.x, a.y);
      const L = cx.lab.get(a.id);
      if (L) for (const p of L.parts) { add(a.x + p.x, a.y + p.y - p.fs * 0.75); add(a.x + p.x + tw(p.t, p.fs), a.y + p.y + p.fs * 0.25); }
    }
    if (!ids) {
      const hw = 0.2 * B;
      for (const r of mol.R.values()) {
        add(r.x1 - hw, r.y1 - hw); add(r.x1 + hw, r.y1 + hw); add(r.x2 - hw, r.y2 - hw); add(r.x2 + hw, r.y2 + hw);
        const o = cx.sch.arrows.get(r.id);
        if (o) { addBox(o.top && o.top.box); addBox(o.bot && o.bot.box); }
      }
      for (const blk of cx.sch.texts.values()) addBox(blk.box);
    }
    return x0 === Infinity ? null : { x0, y0, x1, y1 };
  };
})();

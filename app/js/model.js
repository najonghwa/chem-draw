/* 분자 모델 · 기하 계산 */
(function () {
  'use strict';
  const CD = window.CD;
  const B = (CD.BOND = 40);
  const PI = Math.PI;

  const G = (CD.geo = {
    ang: (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
    dist: (a, b) => Math.hypot(b.x - a.x, b.y - a.y),
    norm(t) { t %= 2 * PI; return t < 0 ? t + 2 * PI : t; },
    adiff(a, b) { const d = Math.abs(G.norm(a) - G.norm(b)); return d > PI ? 2 * PI - d : d; },
    snap: (t, step) => Math.round(t / step) * step,
    at: (p, t, len) => ({ x: p.x + Math.cos(t) * len, y: p.y + Math.sin(t) * len }),
    segDist(p, a, b) {
      const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
      let t = L2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
    },
    inPoly(p, pts) {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i], b = pts[j];
        if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
      }
      return c;
    }
  });

  class Mol {
    // A 원자 · B 결합 · R 반응 화살표 · T 글 (번호는 넷이 같이 쓴다)
    constructor() { this.A = new Map(); this.B = new Map(); this.R = new Map(); this.T = new Map(); this.nid = 1; }
    isEmpty() { return !this.A.size && !this.R.size && !this.T.size; }

    // 반응 화살표: kind = fwd(→) · eq(⇌) · retro(⇒), top/bot = 화살표 위·아래 글(시약·용매·조건)
    addArrow(x1, y1, x2, y2, kind) {
      const r = { id: this.nid++, x1, y1, x2, y2, kind: kind || 'fwd', top: '', bot: '' };
      this.R.set(r.id, r);
      return r;
    }
    addText(x, y, text) {
      const t = { id: this.nid++, x, y, text: text || '' };
      this.T.set(t.id, t);
      return t;
    }

    addAtom(x, y, el, extra) {
      const a = Object.assign({ id: this.nid++, x, y, el: el || 'C', chg: 0, label: null }, extra || {});
      this.A.set(a.id, a);
      return a;
    }
    addBond(a, b, order) {
      if (a === b) return null;
      const ex = this.bondBetween(a, b);
      if (ex) return ex;
      const bd = { id: this.nid++, a, b, order: order || 1, stereo: '', dative: false, dpos: 0 };
      this.B.set(bd.id, bd);
      return bd;
    }
    bondBetween(a, b) {
      for (const bd of this.B.values()) if ((bd.a === a && bd.b === b) || (bd.a === b && bd.b === a)) return bd;
      return null;
    }
    bondsOf(id) {
      const r = [];
      for (const bd of this.B.values()) if (bd.a === id || bd.b === id) r.push(bd);
      return r;
    }
    nbrs(id) { return this.bondsOf(id).map(bd => this.A.get(bd.a === id ? bd.b : bd.a)); }
    removeBond(id) { this.B.delete(id); }
    removeAtom(id) {
      if (!this.A.has(id)) return;
      for (const bd of this.bondsOf(id)) this.B.delete(bd.id);
      this.A.delete(id);
      for (const a of [...this.A.values()]) if (a.ring && a.ring.includes(id)) this.removeAtom(a.id);
    }
    // 결합이 하나도 없는 η 중심점은 지움
    tidy() {
      for (const a of [...this.A.values()]) if (a.el === '*' && !this.bondsOf(a.id).length) this.A.delete(a.id);
    }
    // drop 원자를 keep 으로 합침
    merge(keep, drop) {
      if (keep === drop || !this.A.has(keep) || !this.A.has(drop)) return;
      for (const bd of this.bondsOf(drop)) {
        const o = bd.a === drop ? bd.b : bd.a;
        if (o === keep || this.bondBetween(keep, o)) { this.B.delete(bd.id); continue; }
        if (bd.a === drop) bd.a = keep; else bd.b = keep;
      }
      for (const a of this.A.values()) if (a.ring) a.ring = a.ring.map(r => (r === drop ? keep : r));
      this.A.delete(drop);
    }
    // 수소 계산에 쓰는 결합 차수 합 (배위 결합·η 결합 제외)
    valSum(id) {
      let s = 0;
      for (const bd of this.bondsOf(id)) {
        if (bd.dative) continue;
        const o = this.A.get(bd.a === id ? bd.b : bd.a);
        if (!o || o.el === '*') continue;
        s += bd.order;
      }
      return s;
    }
    hCount(a) {
      if (a.label || a.el === '*') return 0;
      return CD.implicitH(a.el, a.chg, this.valSum(a.id));
    }
    updateCentroids() {
      for (const a of this.A.values()) {
        if (a.el !== '*' || !a.ring) continue;
        let x = 0, y = 0, n = 0;
        for (const r of a.ring) { const q = this.A.get(r); if (q) { x += q.x; y += q.y; n++; } }
        if (n) { a.x = x / n; a.y = y / n; }
      }
    }
    // 이웃 표 (η 중심점 ↔ 고리 원자 포함)
    adj() {
      const m = new Map();
      for (const id of this.A.keys()) m.set(id, []);
      for (const bd of this.B.values()) if (m.has(bd.a) && m.has(bd.b)) { m.get(bd.a).push(bd.b); m.get(bd.b).push(bd.a); }
      for (const a of this.A.values()) if (a.ring) for (const r of a.ring) if (m.has(r)) { m.get(a.id).push(r); m.get(r).push(a.id); }
      return m;
    }
    components() {
      const adj = this.adj(), seen = new Set(), out = [];
      for (const id of this.A.keys()) {
        if (seen.has(id)) continue;
        const comp = [], st = [id];
        seen.add(id);
        while (st.length) {
          const u = st.pop();
          comp.push(u);
          for (const w of adj.get(u)) if (!seen.has(w)) { seen.add(w); st.push(w); }
        }
        out.push(comp);
      }
      return out;
    }
    // 최소 고리 묶음 (원자 id 를 고리 순서대로)
    rings() {
      const ids = [];
      for (const a of this.A.values()) if (a.el !== '*') ids.push(a.id);
      const adj = new Map(ids.map(id => [id, []]));
      const edges = [];
      for (const bd of this.B.values()) {
        if (!adj.has(bd.a) || !adj.has(bd.b)) continue;
        adj.get(bd.a).push([bd.b, bd.id]);
        adj.get(bd.b).push([bd.a, bd.id]);
        edges.push(bd);
      }
      let nc = 0;
      const seen = new Set();
      for (const id of ids) {
        if (seen.has(id)) continue;
        nc++;
        const st = [id];
        seen.add(id);
        while (st.length) { const u = st.pop(); for (const [w] of adj.get(u)) if (!seen.has(w)) { seen.add(w); st.push(w); } }
      }
      const need = edges.length - ids.length + nc;
      if (need <= 0) return [];
      const bfs = (s, t, skip) => {
        const prev = new Map([[s, null]]), q = [s];
        for (let qi = 0; qi < q.length; qi++) {
          const u = q[qi];
          if (u === t) break;
          for (const [w, bid] of adj.get(u)) { if (bid === skip || prev.has(w)) continue; prev.set(w, u); q.push(w); }
        }
        if (!prev.has(t)) return null;
        const path = [];
        for (let u = t; u !== null; u = prev.get(u)) path.push(u);
        return path.reverse();
      };
      const eIdx = new Map(edges.map((e, i) => [e.id, i]));
      const cands = [], keys = new Set();
      for (const e of edges) {
        const p = bfs(e.a, e.b, e.id);
        if (!p) continue;
        const k = p.slice().sort((x, y) => x - y).join(',');
        if (keys.has(k)) continue;
        keys.add(k);
        cands.push(p);
      }
      cands.sort((p, q) => p.length - q.length);
      const basis = [], out = [];
      for (const ring of cands) {
        const v = new Uint8Array(edges.length);
        for (let i = 0; i < ring.length; i++) v[eIdx.get(this.bondBetween(ring[i], ring[(i + 1) % ring.length]).id)] = 1;
        for (const b of basis) if (v[b.p]) for (let k = 0; k < v.length; k++) v[k] ^= b.v[k];
        const p = v.indexOf(1);
        if (p < 0) continue;
        basis.push({ v, p });
        out.push(ring);
        if (out.length >= need) break;
      }
      return out;
    }
    // 분자식 원자 수 (ids 없으면 전체)
    formula(ids) {
      const set = ids ? new Set(ids) : null;
      const cnt = {}, unk = [];
      let chg = 0;
      for (const a of this.A.values()) {
        if ((set && !set.has(a.id)) || a.el === '*') continue;
        chg += a.chg || 0;
        if (a.label) {
          const p = CD.parseLabel(a.label);
          if (!p.ok) { unk.push(a.label); continue; }
          for (const e in p.counts) cnt[e] = (cnt[e] || 0) + p.counts[e];
          continue;
        }
        cnt[a.el] = (cnt[a.el] || 0) + 1;
        const h = this.hCount(a);
        if (h) cnt.H = (cnt.H || 0) + h;
      }
      return { cnt, chg, unk };
    }
    bbox(ids) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const a of this.A.values()) {
        if (ids && !ids.has(a.id)) continue;
        x0 = Math.min(x0, a.x); y0 = Math.min(y0, a.y); x1 = Math.max(x1, a.x); y1 = Math.max(y1, a.y);
      }
      return x0 === Infinity ? null : { x0, y0, x1, y1 };
    }
    toJSON() { return { v: 1, atoms: [...this.A.values()], bonds: [...this.B.values()], arrows: [...this.R.values()], texts: [...this.T.values()] }; }
    static from(o) {
      const m = new Mol();
      for (const a of (o && o.atoms) || []) m.A.set(a.id, Object.assign({ chg: 0, label: null }, a, a.ring ? { ring: a.ring.slice() } : {}));
      for (const b of (o && o.bonds) || []) m.B.set(b.id, Object.assign({ stereo: '', dative: false, dpos: 0 }, b));
      for (const r of (o && o.arrows) || []) m.R.set(r.id, Object.assign({ kind: 'fwd', top: '', bot: '' }, r));
      for (const t of (o && o.texts) || []) m.T.set(t.id, Object.assign({ text: '' }, t));
      let mx = 0;
      for (const M of [m.A, m.B, m.R, m.T]) for (const k of M.keys()) mx = Math.max(mx, k);
      m.nid = mx + 1;
      return m;
    }
  }
  CD.Mol = Mol;

  // p 가까이(결합 길이 × f) 있는 원자
  CD.atomNear = function (mol, p, exclude, f) {
    let best = null, bd = B * (f || 0.3);
    for (const a of mol.A.values()) {
      if (a.id === exclude || a.el === '*') continue;
      const d = Math.hypot(a.x - p.x, a.y - p.y);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  };

  // 새 결합을 낼 방향 (빈 쪽 · 지그재그)
  CD.freeAngle = function (mol, id) {
    const a = mol.A.get(id), ns = mol.nbrs(id);
    if (!ns.length) return -PI / 6;
    if (ns.length === 1) {
      const n = ns[0], t = G.ang(a, n);
      const c1 = t + (2 * PI) / 3, c2 = t - (2 * PI) / 3;
      const cr = w => (n.x - a.x) * (w.y - a.y) - (n.y - a.y) * (w.x - a.x);
      const nn = mol.nbrs(n.id).filter(q => q.id !== id);
      let pick = null;
      if (nn.length) {
        const side = Math.sign(cr(nn[0]));
        if (side) pick = [c1, c2].find(c => Math.sign(cr(G.at(a, c, B))) === -side);
      }
      if (pick == null) pick = Math.abs(Math.cos(c1)) >= Math.abs(Math.cos(c2)) ? c1 : c2;
      const other = pick === c1 ? c2 : c1;
      const free = c => !CD.atomNear(mol, G.at(a, c, B), id, 0.4);
      return free(pick) || !free(other) ? pick : other;
    }
    const s = ns.map(n => G.norm(G.ang(a, n))).sort((x, y) => x - y);
    let best = -1, bestA = 0;
    for (let i = 0; i < s.length; i++) {
      const a1 = s[i], a2 = i + 1 < s.length ? s[i + 1] : s[0] + 2 * PI;
      if (a2 - a1 > best + 1e-9) { best = a2 - a1; bestA = a1 + (a2 - a1) / 2; }
    }
    return bestA;
  };

  // 고리 꼭짓점: 빈 곳(p 중심) · 원자에 붙이기 · 결합에 붙이기(접합)
  CD.ringVerts = function (mol, n, tgt, p) {
    const step = (2 * PI) / n;
    if (tgt && tgt.type === 'bond') {
      const bd = mol.B.get(tgt.id), a = mol.A.get(bd.a), b = mol.A.get(bd.b);
      const L = G.dist(a, b) || B, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      let nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
      let occ = 0;
      for (const id of [a.id, b.id]) for (const q of mol.nbrs(id)) {
        if (q.id === a.id || q.id === b.id) continue;
        occ += Math.sign((q.x - mx) * nx + (q.y - my) * ny);
      }
      const side = occ > 0 ? -1 : occ < 0 ? 1 : (p.x - mx) * nx + (p.y - my) * ny >= 0 ? 1 : -1;
      nx *= side; ny *= side;
      const h = L / (2 * Math.tan(PI / n)), R = L / (2 * Math.sin(PI / n));
      const c = { x: mx + nx * h, y: my + ny * h };
      const a0 = G.ang(c, a);
      const t1 = G.at(c, a0 + step, R);
      const dir = Math.hypot(t1.x - b.x, t1.y - b.y) < L * 0.3 ? 1 : -1;
      const v = [];
      for (let k = 0; k < n; k++) v.push(G.at(c, a0 + dir * step * k, R));
      v[0].id = a.id; v[1].id = b.id;
      return { v, c };
    }
    if (tgt && tgt.type === 'atom') {
      const a = mol.A.get(tgt.id), ns = mol.nbrs(a.id);
      const d = !ns.length ? -PI / 2 : ns.length === 1 ? G.ang(ns[0], a) : CD.freeAngle(mol, a.id);
      const R = B / (2 * Math.sin(PI / n));
      const c = G.at(a, d, R);
      const v = [];
      for (let k = 0; k < n; k++) v.push(G.at(c, d + PI + step * k, R));
      v[0].id = a.id;
      return { v, c };
    }
    const R = B / (2 * Math.sin(PI / n));
    const f0 = -PI / 2 + (n % 4 === 0 ? PI / n : 0);
    const v = [];
    for (let k = 0; k < n; k++) v.push(G.at(p, f0 + step * k, R));
    return { v, c: { x: p.x, y: p.y } };
  };
})();

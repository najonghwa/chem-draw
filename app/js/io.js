/* 파일 · 내보내기: Molfile · SMILES · SVG · PNG */
(function () {
  'use strict';
  const CD = window.CD, B = CD.BOND;

  /* ---------- Molfile (V2000) ---------- */
  function stamp() {
    const d = new Date(), z = n => String(n).padStart(2, '0');
    return z(d.getMonth() + 1) + z(d.getDate()) + z(d.getFullYear() % 100) + z(d.getHours()) + z(d.getMinutes());
  }
  CD.toMolfile = function (mol) {
    const atoms = [...mol.A.values()], idx = new Map(atoms.map((a, i) => [a.id, i + 1]));
    const bonds = [...mol.B.values()].filter(b => idx.has(b.a) && idx.has(b.b));
    const k = 1.5 / B, P = (v, n) => String(v).padStart(n), X = v => v.toFixed(4).padStart(10);
    const L = ['', '  CDweb   ' + stamp() + '2D', '', P(atoms.length, 3) + P(bonds.length, 3) + '  0  0  0  0  0  0  0  0999 V2000'];
    for (const a of atoms) {
      let sym = a.el;
      if (a.label) { const p = CD.parseLabel(a.label), h = p.ok && p.units[p.hi].head; sym = h && CD.EL[h] ? h : '*'; }
      L.push(X(a.x * k) + X(-a.y * k) + X(0) + ' ' + sym.padEnd(3) + ' 0' + '  0'.repeat(11));
    }
    for (const b of bonds) {
      const t = b.dative ? 9 : b.order === 1.5 ? 4 : b.order;
      const st = b.stereo === 'wedge' ? 1 : b.stereo === 'hash' ? 6 : 0;
      L.push(P(idx.get(b.a), 3) + P(idx.get(b.b), 3) + P(t, 3) + P(st, 3) + '  0  0  0');
    }
    const ch = atoms.filter(a => a.chg);
    for (let i = 0; i < ch.length; i += 8) {
      const c = ch.slice(i, i + 8);
      L.push('M  CHG' + P(c.length, 3) + c.map(a => P(idx.get(a.id), 4) + P(a.chg, 4)).join(''));
    }
    for (const a of atoms) if (a.label) { L.push('A  ' + P(idx.get(a.id), 3)); L.push(a.label); }
    L.push('M  END');
    return L.join('\n') + '\n';
  };

  CD.fromMolfile = function (text) {
    const L = text.split(/\r?\n/);
    let ci = L.findIndex((l, i) => i < 12 && /V2000|V3000/.test(l));
    if (ci < 0) ci = 3;
    if (/V3000/.test(L[ci] || '')) throw new Error('V3000 형식은 못 읽음');
    const na = parseInt((L[ci] || '').slice(0, 3), 10), nb = parseInt((L[ci] || '').slice(3, 6), 10);
    if (!(na >= 0) || !(nb >= 0)) throw new Error('Molfile 형식이 아님');
    const raw = [], rb = [];
    for (let i = 0; i < na; i++) {
      const l = L[ci + 1 + i] || '', cc = parseInt(l.slice(36, 39), 10) || 0;
      raw.push({ x: parseFloat(l.slice(0, 10)), y: parseFloat(l.slice(10, 20)), sym: l.slice(31, 34).trim(), chg: cc >= 1 && cc <= 7 && cc !== 4 ? 4 - cc : 0, label: null });
    }
    for (let i = 0; i < nb; i++) {
      const l = L[ci + 1 + na + i] || '';
      rb.push({ a: parseInt(l.slice(0, 3), 10) - 1, b: parseInt(l.slice(3, 6), 10) - 1, t: parseInt(l.slice(6, 9), 10), s: parseInt(l.slice(9, 12), 10) || 0 });
    }
    let reset = false;
    for (let i = ci + 1 + na + nb; i < L.length; i++) {
      const l = L[i];
      if (l.startsWith('M  END') || l.startsWith('$$$$')) break;
      if (l.startsWith('M  CHG')) {
        if (!reset) { raw.forEach(r => { r.chg = 0; }); reset = true; }
        const t = l.trim().split(/\s+/), n = +t[2];
        for (let k = 0; k < n; k++) { const r = raw[+t[3 + 2 * k] - 1]; if (r) r.chg = +t[4 + 2 * k]; }
      } else if (l.startsWith('A  ')) {
        const r = raw[parseInt(l.slice(3), 10) - 1];
        if (r) r.label = (L[i + 1] || '').trim();
        i++;
      }
    }
    let sum = 0, cnt = 0;
    for (const b of rb) { const p = raw[b.a], q = raw[b.b]; if (p && q) { sum += Math.hypot(p.x - q.x, p.y - q.y); cnt++; } }
    const k = cnt && sum > 0 ? B / (sum / cnt) : B / 1.5;
    const m = new CD.Mol(), ids = [];
    for (const r of raw) {
      let el = r.sym, label = null;
      if (r.label) { const res = CD.resolveText(r.label); el = res.el; label = res.label; }
      else if (!CD.EL[el] && el !== '*') { label = el || '?'; el = 'C'; }
      ids.push(m.addAtom(r.x * k, -r.y * k, el, { chg: r.chg, label }).id);
    }
    for (const b of rb) {
      if (ids[b.a] == null || ids[b.b] == null) continue;
      const bd = m.addBond(ids[b.a], ids[b.b], b.t === 4 ? 1.5 : b.t === 2 || b.t === 3 ? b.t : 1);
      if (!bd) continue;
      if (b.t === 9) bd.dative = true;
      if (b.s === 1) bd.stereo = 'wedge'; else if (b.s === 6) bd.stereo = 'hash';
    }
    // '*' 원자: 고리 가운데에 있으면 η 중심점, 아니면 라벨 '*'
    const rings = m.rings();
    for (const a of m.A.values()) {
      if (a.el !== '*') continue;
      for (const r of rings) {
        let x = 0, y = 0;
        r.forEach(id => { const q = m.A.get(id); x += q.x; y += q.y; });
        if (Math.hypot(x / r.length - a.x, y / r.length - a.y) < B * 0.2) { a.ring = r.slice(); break; }
      }
      if (!a.ring) { a.el = 'C'; a.label = '*'; }
    }
    return m;
  };

  /* ---------- SMILES 읽기 (라벨 펼치기용) ---------- */
  function bracket(t) {
    const m = /^(\d+)?([A-Z][a-z]?|[a-z][a-z]?|\*)(@*)(H\d*)?(\+\d+|-\d+|\++|-+)?/.exec(t);
    if (!m) throw new Error('SMILES 원자 [' + t + ']');
    let sym = m[2];
    const arom = /^[a-z]/.test(sym);
    if (arom) sym = sym[0].toUpperCase() + sym.slice(1);
    if (sym !== '*' && !CD.EL[sym]) throw new Error('SMILES 원소 ' + sym);
    let chg = 0;
    const c = m[5];
    if (c) chg = /\d/.test(c) ? parseInt(c, 10) : (c[0] === '+' ? 1 : -1) * c.length;
    const h = m[4] ? (m[4].length > 1 ? parseInt(m[4].slice(1), 10) : 1) : 0;
    return { el: sym, arom, chg, h };
  }
  CD.parseSmiles = function (s) {
    s = s.trim().split(/\s+/)[0];
    const atoms = [], bonds = [], stack = [], rings = {};
    const ORG = /^(Cl|Br|B|C|N|O|P|S|F|I|b|c|n|o|p|s|\*)/;
    let prev = -1, bond = null, i = 0;
    const add = (a, b, o) => {
      if (o === '>') return bonds.push({ a, b, o: 1, dat: true });
      if (o === '<') return bonds.push({ a: b, b: a, o: 1, dat: true });
      if (o == null) o = atoms[a].arom && atoms[b].arom ? 1.5 : 1;
      bonds.push({ a, b, o });
    };
    while (i < s.length) {
      const ch = s[i];
      if (ch === '(') { stack.push(prev); i++; continue; }
      if (ch === ')') { prev = stack.pop(); i++; continue; }
      if (s.startsWith('->', i)) { bond = '>'; i += 2; continue; }
      if (s.startsWith('<-', i)) { bond = '<'; i += 2; continue; }
      if ('-=#:$'.includes(ch)) { bond = { '-': 1, '=': 2, '#': 3, ':': 1.5, $: 4 }[ch]; i++; continue; }
      if (ch === '/' || ch === '\\') { i++; continue; }
      if (ch === '.') { prev = -1; bond = null; i++; continue; }
      if (/[0-9%]/.test(ch)) {
        let num;
        if (ch === '%') { num = s.substr(i + 1, 2); i += 3; } else { num = ch; i++; }
        if (prev < 0) throw new Error('SMILES 고리 번호 위치');
        const r = rings[num];
        if (r) { add(r.at, prev, bond != null ? bond : r.bond); delete rings[num]; }
        else rings[num] = { at: prev, bond };
        bond = null;
        continue;
      }
      let at;
      if (ch === '[') {
        const j = s.indexOf(']', i);
        if (j < 0) throw new Error('SMILES 괄호');
        at = bracket(s.slice(i + 1, j));
        i = j + 1;
      } else {
        const m = ORG.exec(s.slice(i));
        if (!m) throw new Error('SMILES 해석 실패: ' + s.slice(i, i + 6));
        const t = m[0];
        i += t.length;
        at = { el: t === '*' ? '*' : t.length === 1 ? t.toUpperCase() : t, arom: /^[a-z]/.test(t), chg: 0, h: null };
      }
      atoms.push(at);
      if (prev >= 0) add(prev, atoms.length - 1, bond);
      bond = null;
      prev = atoms.length - 1;
    }
    if (Object.keys(rings).length) throw new Error('SMILES 고리가 안 닫힘');
    return { atoms, bonds };
  };

  /* ---------- SMILES 쓰기 (라벨은 펼쳐서, 입체·η 는 생략) ---------- */
  const ORGS = new Set(['B', 'C', 'N', 'O', 'P', 'S', 'F', 'Cl', 'Br', 'I']);
  const SVAL = { B: [3], C: [4], N: [3, 5], O: [2], P: [3, 5], S: [2, 4, 6], F: [1], Cl: [1], Br: [1], I: [1] };
  const AROK = new Set(['B', 'C', 'N', 'O', 'P', 'S']);
  CD.toSmiles = function (mol, ids) {
    const at = [], idx = new Map(), bd = [];
    for (const a of mol.A.values()) {
      if (a.el === '*' || (ids && !ids.has(a.id))) continue;
      idx.set(a.id, at.length);
      at.push({ el: a.el, chg: a.chg || 0, arom: false, h: a.label ? null : mol.hCount(a), lab: a.label });
    }
    for (const b of mol.B.values()) if (idx.has(b.a) && idx.has(b.b)) bd.push({ a: idx.get(b.a), b: idx.get(b.b), o: b.order, dat: b.dative });
    for (let i = 0, n = at.length; i < n; i++) {
      const A = at[i];
      if (!A.lab) continue;
      let fr = null;
      try { const smi = CD.labelSmiles(A.lab); fr = smi && CD.parseSmiles(smi); } catch (e) { fr = null; }
      if (!fr || !fr.atoms.length) { Object.assign(A, { el: '*', chg: 0, h: 0 }); continue; }
      const base = at.length, c0 = A.chg;
      fr.atoms.forEach((fa, j) => {
        const o = { el: fa.el, chg: fa.chg, arom: fa.arom, h: fa.h };
        if (j === 0) { Object.assign(A, o); A.chg += c0; } else at.push(o);
      });
      fr.bonds.forEach(fb => bd.push({ a: fb.a === 0 ? i : base + fb.a - 1, b: fb.b === 0 ? i : base + fb.b - 1, o: fb.o, dat: fb.dat }));
    }
    const n = at.length, nb = at.map(() => []);
    bd.forEach(b => { nb[b.a].push(b); nb[b.b].push(b); if (b.o === 1.5) { at[b.a].arom = true; at[b.b].arom = true; } });
    at.forEach((A, i) => {
      if (A.el === '*') { A.h = 0; return; }
      if (A.h == null) { let s = 0; nb[i].forEach(b => { if (!b.dat) s += b.o; }); A.h = CD.implicitH(A.el, A.chg, s); }
    });
    // 방향족 결합은 단일/이중으로 풀어 씀 (짝이 안 맞는 원자는 [CH] 처럼 수소를 적어 둠 — Cp 등)
    const arB = bd.filter(b => b.o === 1.5);
    if (arB.length) {
      const used = new Set();
      bd.forEach(b => { if (b.o === 2) { used.add(b.a); used.add(b.b); } });
      const left = u => arB.filter(b => (b.a === u || b.b === u) && !used.has(b.a === u ? b.b : b.a)).length;
      const atomsAr = [...new Set(arB.flatMap(b => [b.a, b.b]))];
      for (;;) {
        const free = atomsAr.filter(u => !used.has(u) && left(u) > 0);
        if (!free.length) break;
        free.sort((x, y) => left(x) - left(y) || x - y);
        const u = free[0];
        const cand = arB.filter(b => (b.a === u || b.b === u) && !used.has(b.a === u ? b.b : b.a));
        cand.sort((p, q) => left(p.a === u ? p.b : p.a) - left(q.a === u ? q.b : q.a));
        const b = cand[0];
        b.o = 2; used.add(b.a); used.add(b.b);
      }
      arB.forEach(b => { if (b.o === 1.5) b.o = 1; });
      at.forEach(A => { A.arom = false; });
    }
    const arOf = A => A.arom && AROK.has(A.el);
    function sym(i) {
      const A = at[i];
      if (A.el === '*') return '*';
      const ar = arOf(A), s = ar ? A.el.toLowerCase() : A.el;
      let bare = ORGS.has(A.el) && !A.chg;
      if (bare) {
        let sum = 0, nar = 0;
        nb[i].forEach(b => { if (b.dat) return; if (b.o === 1.5) nar++; else sum += b.o; });
        const tot = ar ? sum + nar + 1 : sum + nar * 1.5;
        const v = SVAL[A.el].find(x => x >= tot - 1e-6);
        const rh = v == null ? 0 : Math.max(0, Math.floor(v - tot + 1e-6));
        if (rh !== A.h) bare = false;
      }
      if (bare) return s;
      return '[' + s + (A.h ? 'H' + (A.h > 1 ? A.h : '') : '') + (A.chg ? (A.chg > 0 ? '+' : '-') + (Math.abs(A.chg) > 1 ? Math.abs(A.chg) : '') : '') + ']';
    }
    function bsym(b, from) {
      if (b.dat) return b.a === from ? '->' : '<-';
      const both = arOf(at[b.a]) && arOf(at[b.b]);
      if (b.o === 2) return '=';
      if (b.o === 3) return '#';
      if (b.o === 1.5) return both ? '' : ':';
      return both ? '-' : '';
    }
    const vis = new Array(n).fill(false), kids = at.map(() => []), rc = at.map(() => []), tree = new Set(), done = new Set();
    function dfs(u, pb) {
      vis[u] = true;
      for (const b of nb[u]) {
        if (b === pb) continue;
        const w = b.a === u ? b.b : b.a;
        if (!vis[w]) { tree.add(b); kids[u].push({ w, b }); dfs(w, b); }
        else if (!tree.has(b) && !done.has(b)) { done.add(b); rc[w].push({ b, open: true }); rc[u].push({ b, open: false }); }
      }
    }
    const free = [], dig = new Map();
    let next = 1;
    const take = () => { if (free.length) { free.sort((x, y) => x - y); return free.shift(); } return next++; };
    const ds = d => (d < 10 ? String(d) : '%' + d);
    function write(u, fb, par) {
      let s = (fb ? bsym(fb, par) : '') + sym(u);
      const rel = [];
      for (const r of rc[u]) {
        if (r.open) { const d = take(); dig.set(r.b, d); s += ds(d); }
        else { const d = dig.get(r.b); s += bsym(r.b, u) + ds(d); rel.push(d); }
      }
      rel.forEach(d => free.push(d));
      kids[u].forEach((c, k) => { const t = write(c.w, c.b, u); s += k < kids[u].length - 1 ? '(' + t + ')' : t; });
      return s;
    }
    const parts = [];
    for (let s0 = 0; s0 < n; s0++) {
      if (vis[s0]) continue;
      // 같은 덩어리에서 이웃이 가장 적은 원자부터
      const comp = [], st = [s0], seen = new Set([s0]);
      while (st.length) { const u = st.pop(); comp.push(u); for (const b of nb[u]) { const w = b.a === u ? b.b : b.a; if (!seen.has(w)) { seen.add(w); st.push(w); } } }
      let start = s0;
      for (const u of comp) if (nb[u].length < nb[start].length || (nb[u].length === nb[start].length && u < start)) start = u;
      dfs(start, null);
      parts.push(write(start, null, -1));
    }
    return parts.join('.');
  };

  /* ---------- 그림 ---------- */
  // 고른 원자만 담은 사본
  // 고른 것만 떼어 낸 사본: ids = 원자, sel = 편집기 선택(화살표·글도 고른 것만)
  CD.subMol = function (mol, ids, sel) {
    const m = CD.Mol.from(JSON.parse(JSON.stringify(mol)));
    if ((!ids || !ids.size) && !sel) return m;
    const keep = new Set(ids || []);
    for (const a of m.A.values()) if (a.el === '*' && a.ring && a.ring.every(r => keep.has(r))) keep.add(a.id);
    for (const a of [...m.A.values()]) if (!keep.has(a.id)) m.A.delete(a.id);
    for (const b of [...m.B.values()]) if (!keep.has(b.a) || !keep.has(b.b)) m.B.delete(b.id);
    for (const id of [...m.R.keys()]) if (!sel || !sel.arrows.has(id)) m.R.delete(id);
    for (const id of [...m.T.keys()]) if (!sel || !sel.texts.has(id)) m.T.delete(id);
    m.tidy();
    return m;
  };
  CD.svgText = function (mol, opt) {
    opt = opt || {};
    const cx = CD.prep(mol), bb = CD.molBox(mol, cx);
    if (!bb) return null;
    const pad = 6, x = bb.x0 - pad, y = bb.y0 - pad, w = bb.x1 - bb.x0 + 2 * pad, h = bb.y1 - bb.y0 + 2 * pad;
    const r = v => v.toFixed(2);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${r(w)}" height="${r(h)}" viewBox="${r(x)} ${r(y)} ${r(w)} ${r(h)}">` +
      (opt.bg ? `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" fill="${opt.bg}"/>` : '') + CD.drawMol(mol, cx) + '</svg>';
  };

  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  // PNG 에 해상도(DPI) 기록 → 워드·PPT 에 넣을 때 원래 크기로
  async function setDpi(blob, dpi) {
    const src = new Uint8Array(await blob.arrayBuffer());
    for (let i = 8; i < Math.min(src.length, 200); i++) if (src[i] === 0x70 && src[i + 1] === 0x48 && src[i + 2] === 0x59 && src[i + 3] === 0x73) return blob;
    const ppm = Math.round(dpi / 0.0254), ch = new Uint8Array(21), dv = new DataView(ch.buffer);
    dv.setUint32(0, 9);
    ch.set([0x70, 0x48, 0x59, 0x73], 4);
    dv.setUint32(8, ppm); dv.setUint32(12, ppm); ch[16] = 1;
    dv.setUint32(17, crc32(ch.subarray(4, 17)));
    const out = new Uint8Array(src.length + 21);
    out.set(src.subarray(0, 33)); out.set(ch, 33); out.set(src.subarray(33), 54);
    return new Blob([out], { type: 'image/png' });
  }
  CD.pngBlob = function (svg, scale, dpi) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = Math.ceil(img.width * scale); c.height = Math.ceil(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => {
          if (!b) return rej(new Error('PNG 만들기 실패'));
          if (!dpi) return res(b);
          setDpi(b, dpi).then(res, () => res(b));
        }, 'image/png');
      };
      img.onerror = () => rej(new Error('그림 변환 실패'));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  };
  CD.download = function (name, data, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type: type || 'text/plain' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };
})();

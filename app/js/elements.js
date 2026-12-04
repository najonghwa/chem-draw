/* 원소 표 · 작용기 약어 · 라벨 해석 */
(function () {
  'use strict';
  const CD = (window.CD = window.CD || {});

  // [기호, 평균 원자량, 대표 동위원소 질량] — 원자번호 순
  const RAW = [
    ['H', 1.008, 1.00782503], ['He', 4.0026, 4.00260325],
    ['Li', 6.94, 7.01600344], ['Be', 9.0122, 9.01218307], ['B', 10.81, 11.00930536], ['C', 12.011, 12], ['N', 14.007, 14.00307401], ['O', 15.999, 15.99491462], ['F', 18.998, 18.99840316], ['Ne', 20.180, 19.99244018],
    ['Na', 22.990, 22.98976928], ['Mg', 24.305, 23.9850417], ['Al', 26.982, 26.98153853], ['Si', 28.085, 27.97692653], ['P', 30.974, 30.97376200], ['S', 32.06, 31.97207117], ['Cl', 35.45, 34.96885268], ['Ar', 39.95, 39.96238312],
    ['K', 39.098, 38.96370649], ['Ca', 40.078, 39.96259086], ['Sc', 44.956, 44.95590828], ['Ti', 47.867, 47.94794198], ['V', 50.942, 50.94395704], ['Cr', 51.996, 51.94050623], ['Mn', 54.938, 54.93804391], ['Fe', 55.845, 55.93493633], ['Co', 58.933, 58.93319429], ['Ni', 58.693, 57.93534241], ['Cu', 63.546, 62.92959772], ['Zn', 65.38, 63.92914201], ['Ga', 69.723, 68.9255735], ['Ge', 72.630, 73.92117776], ['As', 74.922, 74.92159457], ['Se', 78.971, 79.9165218], ['Br', 79.904, 78.9183376], ['Kr', 83.798, 83.91149773],
    ['Rb', 85.468, 84.91178974], ['Sr', 87.62, 87.9056125], ['Y', 88.906, 88.9058403], ['Zr', 91.224, 89.9046977], ['Nb', 92.906, 92.906373], ['Mo', 95.95, 97.90540482], ['Tc', 98, 97.9072124], ['Ru', 101.07, 101.9043441], ['Rh', 102.91, 102.905498], ['Pd', 106.42, 105.9034804], ['Ag', 107.87, 106.9050916], ['Cd', 112.41, 113.9033651], ['In', 114.82, 114.9038788], ['Sn', 118.71, 119.9022016], ['Sb', 121.76, 120.903812], ['Te', 127.60, 129.9062227], ['I', 126.90, 126.9044719], ['Xe', 131.29, 131.9041551],
    ['Cs', 132.91, 132.905452], ['Ba', 137.33, 137.905247], ['La', 138.91, 138.9063563], ['Ce', 140.12, 139.9054431], ['Pr', 140.91, 140.9076576], ['Nd', 144.24, 141.907729], ['Pm', 145, 144.9127559], ['Sm', 150.36, 151.9197397], ['Eu', 151.96, 152.921238], ['Gd', 157.25, 157.9241123], ['Tb', 158.93, 158.9253547], ['Dy', 162.50, 163.9291819], ['Ho', 164.93, 164.9303288], ['Er', 167.26, 165.9302995], ['Tm', 168.93, 168.9342179], ['Yb', 173.05, 173.9388664], ['Lu', 174.97, 174.9407752],
    ['Hf', 178.49, 179.946557], ['Ta', 180.95, 180.9479958], ['W', 183.84, 183.9509309], ['Re', 186.21, 186.9557501], ['Os', 190.23, 191.961477], ['Ir', 192.22, 192.9629216], ['Pt', 195.08, 194.9647917], ['Au', 196.97, 196.9665688], ['Hg', 200.59, 201.9706434], ['Tl', 204.38, 204.9744278], ['Pb', 207.2, 207.9766525], ['Bi', 208.98, 208.9803991], ['Po', 209, 208.9824308], ['At', 210, 209.9871479], ['Rn', 222, 222.0175782],
    ['Fr', 223, 223.019736], ['Ra', 226, 226.0254103], ['Ac', 227, 227.0277523], ['Th', 232.04, 232.0380558], ['Pa', 231.04, 231.0358842], ['U', 238.03, 238.0507884], ['Np', 237, 237.0481736], ['Pu', 244, 244.0642053], ['Am', 243, 243.0613813], ['Cm', 247, 247.0703541], ['Bk', 247, 247.0703073], ['Cf', 251, 251.0795886], ['Es', 252, 252.08298], ['Fm', 257, 257.0951061], ['Md', 258, 258.0984315], ['No', 259, 259.10103], ['Lr', 262, 262.10961],
    ['Rf', 267, 267.12179], ['Db', 268, 268.12567], ['Sg', 269, 269.12863], ['Bh', 270, 270.13336], ['Hs', 269, 269.13375], ['Mt', 278, 278.15631], ['Ds', 281, 281.16451], ['Rg', 282, 282.16912], ['Cn', 285, 285.17712], ['Nh', 286, 286.18221], ['Fl', 289, 289.19042], ['Mc', 290, 290.19598], ['Lv', 293, 293.20449], ['Ts', 294, 294.21046], ['Og', 294, 294.21392]
  ];

  // 주기·족 (f 블록은 f = 1..14)
  function pos(z) {
    if (z <= 2) return { period: 1, group: z === 1 ? 1 : 18 };
    if (z <= 10) return { period: 2, group: z <= 4 ? z - 2 : z + 8 };
    if (z <= 18) return { period: 3, group: z <= 12 ? z - 10 : z };
    if (z <= 36) return { period: 4, group: z - 18 };
    if (z <= 54) return { period: 5, group: z - 36 };
    if (z <= 86) {
      if (z <= 57) return { period: 6, group: z - 54 };
      if (z <= 71) return { period: 6, group: 3, f: z - 57 };
      return { period: 6, group: z - 68 };
    }
    if (z <= 89) return { period: 7, group: z - 86 };
    if (z <= 103) return { period: 7, group: 3, f: z - 89 };
    return { period: 7, group: z - 100 };
  }

  const EL = {};
  RAW.forEach((r, i) => { EL[r[0]] = Object.assign({ sym: r[0], z: i + 1, m: r[1], mono: r[2] }, pos(i + 1)); });
  CD.EL = EL;
  CD.ELIST = RAW.map(r => r[0]);

  // 수소 자동 계산용 원자가 (여기 없는 원소 = 금속 등, 수소 안 붙임)
  const VAL = {
    H: [1], B: [3], C: [4], N: [3], O: [2], F: [1], Al: [3], Si: [4], P: [3, 5], S: [2, 4, 6], Cl: [1],
    Ga: [3], Ge: [4], As: [3, 5], Se: [2, 4, 6], Br: [1], Sb: [3, 5], Te: [2, 4, 6], I: [1, 3, 5]
  };
  CD.implicitH = function (el, chg, sum) {
    let v = VAL[el];
    if (!v) return 0;
    if (chg) {
      const g = EL[el].group;
      if (el === 'H') v = [1 - Math.abs(chg)];
      else if (g === 14) v = v.map(x => x - Math.abs(chg));
      else if (g >= 15) v = v.map(x => x + chg);
      else if (g === 13) v = v.map(x => x - chg);
    }
    for (const x of v) if (x >= sum - 1e-6) return Math.max(0, Math.floor(x - sum + 1e-6));
    return 0;
  };

  function counts(f) {
    const c = {};
    f.replace(/([A-Z][a-z]?)(\d*)/g, (_, e, n) => { c[e] = (c[e] || 0) + (n ? +n : 1); return ''; });
    return c;
  }
  CD.counts = counts;

  // 라벨 안에서 쓰는 약어: [약어, 식, SMILES(첫 원자 = 붙는 원자)]
  const TOKS = [
    ['Me', 'CH3', 'C'], ['Et', 'C2H5', 'CC'],
    ['Pr', 'C3H7', 'CCC'], ['nPr', 'C3H7', 'CCC'], ['n-Pr', 'C3H7', 'CCC'], ['iPr', 'C3H7', 'C(C)C'], ['i-Pr', 'C3H7', 'C(C)C'],
    ['Bu', 'C4H9', 'CCCC'], ['nBu', 'C4H9', 'CCCC'], ['n-Bu', 'C4H9', 'CCCC'], ['iBu', 'C4H9', 'CC(C)C'], ['i-Bu', 'C4H9', 'CC(C)C'],
    ['sBu', 'C4H9', 'C(C)CC'], ['s-Bu', 'C4H9', 'C(C)CC'], ['tBu', 'C4H9', 'C(C)(C)C'], ['t-Bu', 'C4H9', 'C(C)(C)C'],
    ['Ph', 'C6H5', 'c1ccccc1'], ['Bn', 'C7H7', 'Cc1ccccc1'], ['Cy', 'C6H11', 'C1CCCCC1'], ['Mes', 'C9H11', 'c1c(C)cc(C)cc1C'], ['Tol', 'C7H7', 'c1ccc(C)cc1'],
    ['Ac', 'C2H3O', 'C(C)=O'], ['Bz', 'C7H5O', 'C(=O)c1ccccc1'], ['Piv', 'C5H9O', 'C(=O)C(C)(C)C'], ['Boc', 'C5H9O2', 'C(=O)OC(C)(C)C'], ['Cbz', 'C8H7O2', 'C(=O)OCc1ccccc1'],
    ['Ts', 'C7H7O2S', 'S(=O)(=O)c1ccc(C)cc1'], ['Ms', 'CH3O2S', 'S(C)(=O)=O'], ['Tf', 'CF3O2S', 'S(=O)(=O)C(F)(F)F'],
    ['TMS', 'C3H9Si', '[Si](C)(C)C'], ['TES', 'C6H15Si', '[Si](CC)(CC)CC'], ['TBS', 'C6H15Si', '[Si](C)(C)C(C)(C)C'], ['TBDMS', 'C6H15Si', '[Si](C)(C)C(C)(C)C'], ['TIPS', 'C9H21Si', '[Si](C(C)C)(C(C)C)C(C)C'],
    ['Cp', 'C5H5', 'C1C=CC=C1'], ['Cp*', 'C10H15', 'C1(C)C(C)=C(C)C(C)=C1C'], ['MeCp', 'C6H7', 'C1C(C)=CC=C1'], ['EtCp', 'C7H9', 'C1C(CC)=CC=C1'],
    ['iPrCp', 'C8H11', 'C1C(C(C)C)=CC=C1'], ['nPrCp', 'C8H11', 'C1C(CCC)=CC=C1'], ['nBuCp', 'C9H13', 'C1C(CCCC)=CC=C1'], ['tBuCp', 'C9H13', 'C1C(C(C)(C)C)=CC=C1'],
    ['acac', 'C5H7O2', 'OC(C)=CC(C)=O'], ['hfac', 'C5HF6O2', 'OC(C(F)(F)F)=CC(=O)C(F)(F)F'], ['thd', 'C11H19O2', 'OC(C(C)(C)C)=CC(=O)C(C)(C)C'], ['tmhd', 'C11H19O2', 'OC(C(C)(C)C)=CC(=O)C(C)(C)C']
  ];
  const TOK = {};
  TOKS.forEach(([k, f, s]) => { TOK[k] = { c: counts(f), smi: s }; });
  const TOK_KEYS = Object.keys(TOK).sort((a, b) => b.length - a.length);
  CD.TOK = TOK;

  // 라벨 통째로 쓰는 SMILES (원자 수는 parseLabel 이 셈)
  const WHOLE = {
    CO2Me: 'C(=O)OC', CO2Et: 'C(=O)OCC', CO2H: 'C(=O)O', COOH: 'C(=O)O', CHO: 'C=O', CN: 'C#N', NO2: '[N+](=O)[O-]', CF3: 'C(F)(F)F',
    OAc: 'OC(C)=O', OTf: 'OS(=O)(=O)C(F)(F)F', OTs: 'OS(=O)(=O)c1ccc(C)cc1', OMs: 'OS(C)(=O)=O', NHBoc: 'NC(=O)OC(C)(C)C',
    CO: '[C-]#[O+]', N3: 'N=[N+]=[N-]', NCO: 'N=C=O', NCS: 'N=C=S', SCN: 'SC#N'
  };

  // 라벨 → 단위들 [{t, head, n, inner}] · 원자 수 · 붙는 단위 번호(hi)
  const pcache = new Map();
  CD.parseLabel = function (s) {
    if (pcache.has(s)) return pcache.get(s);
    let i = 0;
    function group(depth) {
      const units = [], cnt = {};
      while (i < s.length) {
        if (s[i] === ')') { if (!depth) throw 0; break; }
        const start = i;
        let c, head = null, inner = null;
        if (s[i] === '(') {
          i++;
          const g = group(depth + 1);
          if (s[i] !== ')') throw 0;
          inner = s.slice(start + 1, i);
          i++;
          c = g.cnt;
        } else {
          const k = TOK_KEYS.find(t => s.startsWith(t, i));
          if (k) { c = TOK[k].c; head = k; i += k.length; }
          else {
            const m = /^[A-Z][a-z]?/.exec(s.slice(i));
            if (!m) throw 0;
            let sym = m[0];
            if (!EL[sym]) { if (sym.length === 2 && EL[sym[0]]) sym = sym[0]; else throw 0; }
            c = { [sym]: 1 }; head = sym; i += sym.length;
          }
        }
        const d = /^\d+/.exec(s.slice(i));
        const n = d ? +d[0] : 1;
        if (d) i += d[0].length;
        for (const e in c) cnt[e] = (cnt[e] || 0) + c[e] * n;
        units.push({ t: s.slice(start, i), head, n, inner });
      }
      return { units, cnt };
    }
    let r;
    try {
      const g = group(0);
      if (i !== s.length || !g.units.length) throw 0;
      let hi = g.units.findIndex(u => u.head && EL[u.head] && u.head !== 'H');
      if (hi < 0) hi = 0;
      r = { ok: true, units: g.units, counts: g.cnt, hi };
    } catch (e) {
      r = { ok: false, units: [{ t: s, head: null, n: 1, inner: null }], counts: {}, hi: 0 };
    }
    pcache.set(s, r);
    return r;
  };

  // 입력 글자 → 원소 또는 라벨
  CD.resolveText = function (txt) {
    txt = (txt || '').trim();
    if (!txt) return { el: 'C', label: null };
    if (TOK[txt] || WHOLE[txt]) return { el: 'C', label: txt };
    let s = txt;
    if (/^[a-z][a-z]?$/.test(s)) s = s[0].toUpperCase() + s.slice(1);
    if (EL[s]) return { el: s, label: null };
    return { el: 'C', label: txt };
  };

  // 라벨 → SMILES 조각 (첫 원자 = 붙는 원자), 모르면 null
  const ORG = ['B', 'C', 'N', 'O', 'P', 'S', 'F', 'Cl', 'Br', 'I'];
  CD.labelSmiles = function (label) {
    if (WHOLE[label]) return WHOLE[label];
    if (TOK[label]) return TOK[label].smi;
    const p = CD.parseLabel(label);
    if (!p.ok) return null;
    let units = p.units.slice();
    if (p.hi === units.length - 1 && p.hi > 0) units.reverse();
    else if (p.hi !== 0) return null;
    const head = units[0];
    if (!head.head || !EL[head.head] || head.n !== 1) return null;
    let hc = 0;
    const br = [];
    for (const u of units.slice(1)) {
      let smi = null;
      if (u.head === 'H') { hc += u.n; continue; }
      if (u.head && TOK[u.head]) smi = TOK[u.head].smi;
      else if (u.head && ['F', 'Cl', 'Br', 'I'].includes(u.head)) smi = u.head;
      else if (u.inner) smi = CD.labelSmiles(u.inner);
      if (!smi) return null;
      for (let k = 0; k < u.n; k++) br.push(smi);
    }
    const h = head.head;
    const a = ORG.includes(h) && !hc ? h : '[' + h + (hc ? 'H' + (hc > 1 ? hc : '') : '') + ']';
    return a + br.map(s => '(' + s + ')').join('');
  };

  // 힐 순서 [[원소, 개수], ...]
  CD.hill = function (cnt) {
    const ks = Object.keys(cnt).filter(k => cnt[k] > 0);
    if (cnt.C) return ['C', 'H'].concat(ks.filter(k => k !== 'C' && k !== 'H').sort()).filter(k => cnt[k] > 0).map(k => [k, cnt[k]]);
    return ks.sort().map(k => [k, cnt[k]]);
  };
  CD.mass = function (cnt, key) {
    let m = 0;
    for (const k in cnt) m += (EL[k] ? EL[k][key] : 0) * cnt[k];
    return m;
  };
})();

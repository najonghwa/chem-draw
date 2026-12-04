/* 자주 쓰는 precursor 틀 */
(function () {
  'use strict';
  const CD = window.CD, G = CD.geo, B = CD.BOND, PI = Math.PI;

  // 중심 원자에 [각도(도, 화면 기준 아래 = 90), 원소/작용기] 다리 붙이기
  function legs(m, M, list) {
    for (const [deg, t] of list) {
      const q = G.at(M, (deg * PI) / 180, B * 1.25);
      const r = CD.resolveText(t);
      m.addBond(M.id, m.addAtom(q.x, q.y, r.el, { label: r.label }).id);
    }
  }
  // 위에 Cp 고리 + η 결합
  function cp(m, M) {
    const n = 5, R = B / (2 * Math.sin(PI / n)), c = { x: M.x, y: M.y - 1.7 * B };
    const ids = [];
    for (let k = 0; k < n; k++) { const q = G.at(c, -PI / 2 + (2 * PI * k) / n, R); ids.push(m.addAtom(q.x, q.y).id); }
    for (let k = 0; k < n; k++) m.addBond(ids[k], ids[(k + 1) % n], 1.5);
    m.addBond(m.addAtom(c.x, c.y, '*', { ring: ids }).id, M.id);
  }
  const X4 = l => [[0, l], [90, l], [180, l], [270, l]];
  const STOOL = l => [[150, l], [90, l], [30, l]];

  CD.TEMPLATES = [
    { name: 'CpHf(NMe2)3', title: 'CpHf(NMe₂)₃', make: m => { const M = m.addAtom(0, 0, 'Hf'); cp(m, M); legs(m, M, STOOL('NMe2')); } },
    { name: 'CpZr(NMe2)3', title: 'CpZr(NMe₂)₃', make: m => { const M = m.addAtom(0, 0, 'Zr'); cp(m, M); legs(m, M, STOOL('NMe2')); } },
    { name: 'Hf(NMe2)4', title: 'TDMAH', make: m => legs(m, m.addAtom(0, 0, 'Hf'), X4('NMe2')) },
    { name: 'Hf(NEtMe)4', title: 'TEMAH', make: m => legs(m, m.addAtom(0, 0, 'Hf'), X4('NEtMe')) },
    { name: 'Zr(NEtMe)4', title: 'TEMAZ', make: m => legs(m, m.addAtom(0, 0, 'Zr'), X4('NEtMe')) },
    { name: 'Hf(OtBu)4', title: 'Hf tert-butoxide', make: m => legs(m, m.addAtom(0, 0, 'Hf'), X4('OtBu')) },
    { name: 'Zr(OtBu)4', title: 'Zr tert-butoxide', make: m => legs(m, m.addAtom(0, 0, 'Zr'), X4('OtBu')) },
    { name: 'Ti(NMe2)4', title: 'TDMAT', make: m => legs(m, m.addAtom(0, 0, 'Ti'), X4('NMe2')) },
    { name: 'HSi(NMe2)3', title: '3DMAS', make: m => legs(m, m.addAtom(0, 0, 'Si'), [[270, 'H'], [180, 'NMe2'], [0, 'NMe2'], [90, 'NMe2']]) },
    { name: 'AlMe3', title: 'TMA', make: m => legs(m, m.addAtom(0, 0, 'Al'), [[270, 'Me'], [30, 'Me'], [150, 'Me']]) }
  ];

  CD.tplFrag = function (t) {
    const m = new CD.Mol();
    t.make(m);
    return JSON.parse(JSON.stringify(m));
  };
})();

/* 틀 모음: 기본 틀 + 내가 저장한 틀 (저장 · 이름 바꾸기 · 그림 바꾸기 · 지우기 · 기본 틀 되살리기)
   이 브라우저(localStorage)에만 저장한다 — 같은 주소를 열어도 사람(브라우저)마다 따로. 기본 틀은 모두 같다(templates.js). */
(function () {
  'use strict';
  const CD = window.CD;
  const KEY = 'chemdraw.tpls';
  const lib = (CD.lib = { items: [], onChange: null });

  // 기본 틀(templates.js) → 자료. id 는 이름으로 고정 — 지웠다가 되살릴 때 같은 틀로 본다
  lib.seeds = () => CD.TEMPLATES.map(t => ({ id: 'b:' + t.name, name: t.name, title: t.title, mol: CD.tplFrag(t) }));
  lib.newId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  lib.missing = () => { const ids = new Set(lib.items.map(t => t.id)); return lib.seeds().filter(t => !ids.has(t.id)); };

  // 목록 연산
  function apply(items, o) {
    const has = id => items.some(t => t.id === id);
    switch (o.op) {
      case 'add': return has(o.item.id) ? items : items.concat([o.item]);
      case 'del': return items.filter(t => t.id !== o.id);
      case 'set':
        if (!has(o.id)) throw new Error('없는 틀'); // 다른 탭에서 지운 틀
        return items.map(t => (t.id === o.id ? Object.assign({}, t, o.fields) : t));
      case 'restore': { // o.items = 기본 틀 전체 — 빠진 것만 제자리에(고친 기본 틀은 고친 대로)
        const sids = new Set(o.items.map(t => t.id)), now = new Map(items.map(t => [t.id, t]));
        return o.items.map(t => now.get(t.id) || t).concat(items.filter(t => !sids.has(t.id)));
      }
    }
    throw new Error(o.op);
  }

  // 저장본 — 아직 없거나 깨졌으면 기본 틀
  function read() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(s)) return s;
    } catch (e) { /* 깨진 저장본 */ }
    return lib.seeds();
  }
  lib.load = () => (lib.items = read());

  // o = {op:'add', item} | {op:'del', id} | {op:'set', id, fields} | {op:'restore', items}
  // 같은 브라우저의 다른 탭이 바꾼 것을 덮지 않게 늘 저장본을 새로 읽어 그 위에 얹는다
  lib.op = function (o) {
    const next = apply(read(), o);
    localStorage.setItem(KEY, JSON.stringify(next));
    return (lib.items = next);
  };

  // 다른 탭에서 바꾸면 이 탭 목록도 새로
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    lib.load();
    if (lib.onChange) lib.onChange();
  });
})();

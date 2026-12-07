/* 틀 모음: 기본 틀 + 내가 저장한 틀 (저장 · 이름 바꾸기 · 그림 바꾸기 · 지우기 · 기본 틀 되살리기)
   serve.py 로 열면 서버 파일(data/templates.json)에 — 브라우저·주소가 바뀌어도 남고 같은 서버를 쓰는 사람이 함께 본다.
   index.html 을 파일로 열면 이 브라우저(localStorage)에. */
(function () {
  'use strict';
  const CD = window.CD;
  const KEY = 'chemdraw.tpls', API = 'api/templates';
  const lib = (CD.lib = { items: [], server: false });

  // 기본 틀(templates.js) → 자료. id 는 이름으로 고정 — 지웠다가 되살릴 때 같은 틀로 본다
  lib.seeds = () => CD.TEMPLATES.map(t => ({ id: 'b:' + t.name, name: t.name, title: t.title, mol: CD.tplFrag(t) }));
  lib.newId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  lib.missing = () => { const ids = new Set(lib.items.map(t => t.id)); return lib.seeds().filter(t => !ids.has(t.id)); };

  // 목록 연산 — serve.py 의 apply 와 같은 규칙
  function apply(items, o) {
    const has = id => items.some(t => t.id === id);
    switch (o.op) {
      case 'add': return has(o.item.id) ? items : items.concat([o.item]);
      case 'del': return items.filter(t => t.id !== o.id);
      case 'set':
        if (!has(o.id)) throw new Error('없는 틀');
        return items.map(t => (t.id === o.id ? Object.assign({}, t, o.fields) : t));
      case 'restore': { // o.items = 기본 틀 전체 — 빠진 것만 제자리에(고친 기본 틀은 고친 대로)
        const sids = new Set(o.items.map(t => t.id)), now = new Map(items.map(t => [t.id, t]));
        return o.items.map(t => now.get(t.id) || t).concat(items.filter(t => !sids.has(t.id)));
      }
    }
    throw new Error(o.op);
  }

  lib.load = async function () {
    if (location.protocol !== 'file:') {
      let r = null;
      try { r = await fetch(API, { cache: 'no-store' }); } catch (e) { /* 서버가 안 받음 */ }
      if (r && r.ok && (r.headers.get('content-type') || '').includes('json')) {
        const j = await r.json();
        lib.server = true;
        lib.items = Array.isArray(j.items) ? j.items : lib.seeds();
        return lib.items;
      }
      // 틀 저장이 있는 서버인데 못 읽음(파일이 깨짐 · 잠깐 끊김) — 말없이 브라우저 저장으로 넘어가지 않는다
      if ((r && r.status >= 500) || lib.server) {
        lib.server = true;
        if (!lib.items.length) lib.items = lib.seeds();
        throw new Error('서버 ' + (r ? r.status : '응답 없음'));
      }
    }
    lib.server = false;
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      lib.items = Array.isArray(s) ? s : lib.seeds();
    } catch (e) { lib.items = lib.seeds(); }
    return lib.items;
  };

  // o = {op:'add', item} | {op:'del', id} | {op:'set', id, fields} | {op:'restore', items}
  lib.op = async function (o) {
    if (lib.server) {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ seed: lib.seeds() }, o)) });
      if (!r.ok) throw new Error('서버 ' + r.status);
      lib.items = (await r.json()).items;
    } else {
      const next = apply(lib.items, o);
      localStorage.setItem(KEY, JSON.stringify(next));
      lib.items = next;
    }
    return lib.items;
  };
})();

#!/usr/bin/env python3
"""구조식 그리기 서버 — app/ 화면 + 틀 저장(data/templates.json)

    python3 serve.py [포트]      기본 8791, 모든 주소(0.0.0.0)에서 받음

틀은 GET/POST api/templates 로 읽고 바꾼다. 바꾸기는 연산(add·del·set·restore) 단위라
여러 사람이 같이 써도 서로 덮어쓰지 않는다. 저장 폴더는 CHEMDRAW_DATA 로 바꿀 수 있다(시험용).
"""
import json
import os
import sys
import tempfile
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(ROOT, 'app')
DATA = os.environ.get('CHEMDRAW_DATA') or os.path.join(ROOT, 'data')
TPL = os.path.join(DATA, 'templates.json')
LOCK = threading.Lock()
MAX_BODY = 4 * 1024 * 1024
MAX_ITEMS = 500


def load():
    """저장된 틀 목록. 아직 저장한 적 없으면 None(화면은 기본 틀을 보여 준다)."""
    try:
        with open(TPL, encoding='utf-8') as f:
            items = json.load(f)
    except FileNotFoundError:
        return None
    if not isinstance(items, list):
        raise ValueError('templates.json 형식')
    return items


def save(items):
    os.makedirs(DATA, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=DATA, suffix='.tmp')
    with os.fdopen(fd, 'w', encoding='utf-8') as f:
        json.dump(items, f, ensure_ascii=False)
    os.replace(tmp, TPL)


def good(t):
    return (isinstance(t, dict) and isinstance(t.get('id'), str) and 0 < len(t['id']) <= 80
            and isinstance(t.get('name'), str) and 0 < len(t['name']) <= 80
            and isinstance(t.get('mol'), dict) and isinstance(t['mol'].get('atoms'), list))


def apply(items, o):
    """app/js/library.js 의 apply 와 같은 규칙."""
    op, ids = o.get('op'), {t['id'] for t in items}
    if op == 'add' and good(o.get('item')):
        return items if o['item']['id'] in ids else items + [o['item']]
    if op == 'del' and isinstance(o.get('id'), str):
        return [t for t in items if t['id'] != o['id']]
    if op == 'set' and isinstance(o.get('fields'), dict):
        if o.get('id') not in ids:  # 그사이 다른 사람이 지운 틀
            raise ValueError('set: no such template')
        f = {k: v for k, v in o['fields'].items() if k in ('name', 'title', 'mol')}
        out = [dict(t, **f) if t['id'] == o.get('id') else t for t in items]
        if not all(good(t) for t in out):
            raise ValueError('set')
        return out
    if op == 'restore' and isinstance(o.get('items'), list):  # 기본 틀 전체 — 빠진 것만 제자리에
        seed = [t for t in o['items'] if good(t)]
        sids, now = {t['id'] for t in seed}, {t['id']: t for t in items}
        return [now.get(t['id'], t) for t in seed] + [t for t in items if t['id'] not in sids]
    raise ValueError('op')


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.css': 'text/css',
                      '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2'}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=APP, **k)

    def _api(self):
        return self.path.split('?', 1)[0].endswith('/api/templates')

    def _json(self, obj, code=200):
        b = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def end_headers(self):
        # 브라우저가 매번 바뀌었는지 묻게(안 바뀌면 304) — git pull 뒤 옛 js·css 가 남지 않는다
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def do_GET(self):
        if not self._api():
            return super().do_GET()
        try:
            with LOCK:
                items = load()
        except ValueError:
            return self.send_error(500, 'templates.json broken')
        self._json({'items': items})

    def do_POST(self):
        if not self._api():
            return self.send_error(404)
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if n <= 0 or n > MAX_BODY:
                return self.send_error(413)
            o = json.loads(self.rfile.read(n).decode('utf-8'))
            with LOCK:
                items = load()
                if items is None:  # 처음 바꿀 때 기본 틀(seed)에서 시작
                    seed = o.get('seed')
                    items = [t for t in seed if good(t)] if isinstance(seed, list) else []
                items = apply(items, o)
                if len(items) > MAX_ITEMS:
                    raise ValueError('too many')
                save(items)
        except (ValueError, TypeError, AttributeError, KeyError):
            return self.send_error(400)
        except OSError:  # 저장 폴더에 못 씀(권한·디스크)
            return self.send_error(500, 'templates.json write failed')
        self._json({'items': items})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
    srv = ThreadingHTTPServer(('0.0.0.0', port), Handler)
    print(f'chem-draw http://127.0.0.1:{port}  templates={TPL}', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()

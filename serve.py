#!/usr/bin/env python3
"""구조식 그리기 서버 — app/ 화면만 내보낸다

    python3 serve.py [포트]      기본 8791, 모든 주소(0.0.0.0)에서 받음

그림과 틀은 서버가 아니라 각자의 브라우저에 저장된다 — 같은 주소를 열어도 사람마다 따로.
"""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

APP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'app')


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.css': 'text/css',
                      '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2'}

    def __init__(self, *a, **k):
        super().__init__(*a, directory=APP, **k)

    def end_headers(self):
        # 브라우저가 매번 바뀌었는지 묻게(안 바뀌면 304) — git pull 뒤 옛 js·css 가 남지 않는다
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
    srv = ThreadingHTTPServer(('0.0.0.0', port), Handler)
    print(f'chem-draw http://127.0.0.1:{port}', flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()

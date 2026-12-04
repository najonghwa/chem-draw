#!/bin/sh
# 구조식 그리기 서버 — sh run.sh [포트] (기본 8791) · 끄기: sh run.sh stop
# serve.py: app/ 화면만 내보내고, 틀은 data/templates.json 에 저장한다.
cd "$(dirname "$0")" || exit 1

# 이전 판(python3 -m http.server)으로 켠 서버도 알아본다 — git pull 뒤 stop 이 먹게
ours() { [ -f .server.pid ] && grep -qE 'serve\.py|http\.server' "/proc/$(cat .server.pid)/cmdline" 2>/dev/null; }

if [ "$1" = stop ]; then
  if ours; then kill "$(cat .server.pid)" && echo "꺼짐"; else echo "켜져 있지 않음"; fi
  rm -f .server.pid
  exit 0
fi

if ours; then echo "이미 켜짐 (끄기: sh run.sh stop)"; exit 0; fi
PORT="${1:-8791}"
PY="$(command -v python3 || command -v python)" || { echo "python3 없음"; exit 1; }
nohup "$PY" serve.py "$PORT" > .server.log 2>&1 &
echo $! > .server.pid
sleep 1
if ours; then
  echo "켜짐: 포트 $PORT — 워크스페이스 포트 공유 주소 또는 http://<서버>:$PORT"
  echo "끄기: sh run.sh stop"
else
  echo "실패:"; cat .server.log; rm -f .server.pid; exit 1
fi

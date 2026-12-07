#!/usr/bin/env bash
# 이 맥의 앱을 임시 인터넷 주소로 공유한다 (친구·노트북에서 열기). 끝내려면 이 창에서 Ctrl+C.
# - 완성본(빌드)만 공개한다. 개발 서버(소스 파일)는 공개하지 않는다.
# - 이 맥이 켜져 있고 이 스크립트가 도는 동안만 열린다. 공유하는 동안 맥 잠자기를 막는다.
# - 주소는 켤 때마다 바뀐다. 주소를 아는 사람은 누구나 열 수 있으니 필요한 사람에게만 보낼 것.
set -euo pipefail
cd "$(dirname "$0")/.."

command -v cloudflared >/dev/null || { echo "cloudflared가 필요합니다:  brew install cloudflared"; exit 1; }
[ -d node_modules ] || { echo "먼저 한 번:  npm install"; exit 1; }
[ -f public/catalog/catalog.json ] || echo "주의: public/catalog 가 없어 더미 상품으로 보입니다 (docs/SHARE.md 참고)"

LOG_DIR=$(mktemp -d "${TMPDIR:-/tmp}/viet-share.XXXX")
cleanup() { kill "${TUNNEL:-}" "${PREVIEW:-}" 2>/dev/null || true; }
trap cleanup EXIT INT TERM

echo "1/3 완성본 만드는 중..."
npm run build >"$LOG_DIR/build.log" 2>&1 || { echo "빌드 실패: $LOG_DIR/build.log"; exit 1; }

echo "2/3 앱 켜는 중 (이 맥: http://localhost:4173)"
npx vite preview --port 4173 --strictPort >"$LOG_DIR/preview.log" 2>&1 &
PREVIEW=$!
for _ in $(seq 1 30); do curl -sf -o /dev/null http://localhost:4173 && break; sleep 0.5; done

echo "3/3 임시 인터넷 주소 만드는 중..."
# 무료 임시 주소 서비스가 가끔 한 번에 안 열린다 → 최대 3번까지 다시 시도
URL=""
for attempt in 1 2 3; do
  cloudflared tunnel --no-autoupdate --url http://localhost:4173 >"$LOG_DIR/tunnel.log" 2>&1 &
  TUNNEL=$!
  for _ in $(seq 1 40); do
    URL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' "$LOG_DIR/tunnel.log" | head -1 || true)
    [ -n "$URL" ] && break
    kill -0 "$TUNNEL" 2>/dev/null || break   # 터널이 바로 끝났으면 기다리지 않고 다시 시도
    sleep 1
  done
  [ -n "$URL" ] && break
  kill "$TUNNEL" 2>/dev/null || true
  echo "   주소 만들기 실패 ($attempt/3): $(grep -iE 'error|failed' "$LOG_DIR/tunnel.log" | tail -1)"
  sleep 3
done
if [ -z "$URL" ]; then echo "주소를 못 만들었습니다. 잠시 뒤 다시 실행하세요. 기록: $LOG_DIR/tunnel.log"; exit 1; fi
# 공유하는 동안 잠자기 방지 (터널이 끝나면 같이 끝남). caffeinate는 맥 전용이라 Windows·리눅스에서는 건너뜀
if command -v caffeinate >/dev/null; then caffeinate -dims -w "$TUNNEL" & fi

echo
echo "  공유 주소:  $URL"
echo
echo "  친구·노트북 브라우저에서 이 주소를 여세요. (처음 몇 초는 안 열릴 수 있음)"
echo "  끝내려면 이 창에서 Ctrl+C"
wait "$TUNNEL"

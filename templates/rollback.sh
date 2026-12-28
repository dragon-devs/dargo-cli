#!/usr/bin/env bash
set -euo pipefail

APP="$1"
DEPLOY_PATH="$2"
PM2_NAME="$3"
TARGET_RELEASE="$4"
PORT="${5:-3000}"

RELEASES="$DEPLOY_PATH/releases"
CURRENT="$DEPLOY_PATH/current"

if [ -n "$TARGET_RELEASE" ]; then
  PREV="$RELEASES/$TARGET_RELEASE"
else
  # Fallback: Get previous release folder (exclude archives)
  PREV_NAME=$(ls -1dt $RELEASES/*/ | sed -n '2p')
  PREV="$PREV_NAME"
fi

if [ ! -d "$PREV" ]; then
  echo "Release directory not found: $PREV"
  exit 1
fi

echo "== Rolling back $APP to $PREV =="

# Update symlink
ln -sfn "$PREV" "$CURRENT"

# Restart PM2 cleanly
pm2 delete "$PM2_NAME" 2>/dev/null || true
cd "$CURRENT"
PORT="$PORT" pm2 start pnpm --name "$PM2_NAME" -- start
pm2 save

# Older dargo versions always proxied to port 3000. Point those configs at the configured port.
NGINX_CONF="/etc/nginx/sites-available/${APP}"
if [ "$PORT" != "3000" ] && grep -q "proxy_pass http://127.0.0.1:3000;" "$NGINX_CONF" 2>/dev/null; then
    echo "== Updating Nginx to proxy to port $PORT =="
    sudo sed -i "s|proxy_pass http://127.0.0.1:3000;|proxy_pass http://127.0.0.1:${PORT};|" "$NGINX_CONF"
    sudo systemctl reload nginx
fi

echo "Rolled back to $PREV"

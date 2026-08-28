#!/bin/sh
set -e
APP="${HOOK_APP_URL:-http://app:3000}"
HOSTS="${WEBRTC_ADDITIONAL_HOSTS:-}"
if [ -n "$HOSTS" ]; then
  LIST=""
  IFS=","
  for h in $HOSTS; do
    h=$(echo "$h" | tr -d " ")
    [ -z "$h" ] && continue
    if [ -n "$LIST" ]; then
      LIST="$LIST, \"$h\""
    else
      LIST="\"$h\""
    fi
  done
  WEBRTC="[$LIST]"
else
  WEBRTC="[]"
fi
sed -e "s|__HOOK_SECRET__|${HOOK_SECRET:-replace-hook-secret}|g" \
    -e "s|__HOOK_APP__|${APP}|g" \
    -e "s|__WEBRTC_HOSTS__|${WEBRTC}|g" \
    /mediamtx.yml > /tmp/mediamtx.yml
mkdir -p /recordings
exec /usr/local/bin/mediamtx /tmp/mediamtx.yml

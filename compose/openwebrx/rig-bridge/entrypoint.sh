#!/bin/sh
# RIGCTLD=host:port: runs only the HTTP bridge, using that remote rigctld.
# Otherwise: runs the HTTP bridge, and keeps a local rigctld attached to the radio as it is
# switched off and on. The container stays up while the radio is missing.
set -u

RIG_MODEL="${RIG_MODEL:-2057}"
RIG_DEVICE="${RIG_DEVICE:-/host-dev/serial/by-id/*QMX*}"   # may be a glob, first match wins
RIG_BAUD="${RIG_BAUD:-38400}"
RIGCTLD="${RIGCTLD:-}"

set -- --use-rigctld "${RIGCTLD:-127.0.0.1:4532}" --bind 0.0.0.0 --http-port 8075 \
       --page-port "${OWRX_HTTP_PORT:-8073}"
for c in ${RIG_ALLOW_CLIENTS:-}; do set -- "$@" --allow-client "$c"; done
for o in ${RIG_ALLOW_ORIGINS:-}; do set -- "$@" --allow-origin "$o"; done
[ -n "$RIGCTLD" ] && exec python3 -u -I /opt/rig-bridge/rig_bridge.py "$@"
python3 -u -I /opt/rig-bridge/rig_bridge.py "$@" &
bridge=$!

find_dev() { for d in $RIG_DEVICE; do [ -c "$d" ] && { echo "$d"; return; }; done; }
ident() { stat -Lc '%i %t:%T' "$1" 2>/dev/null; }

waiting=
while kill -0 "$bridge" 2>/dev/null; do
  dev=$(find_dev)
  if [ -z "$dev" ]; then
    [ -n "$waiting" ] || echo "waiting for radio at $RIG_DEVICE"
    waiting=1; sleep 3; continue
  fi
  waiting=
  id=$(ident "$dev")
  echo "starting rigctld: model $RIG_MODEL on $dev"
  rigctld -m "$RIG_MODEL" -r "$dev" -s "$RIG_BAUD" -T 127.0.0.1 -t 4532 &
  rig=$!
  # Restart rigctld when it exits, or when the radio is unplugged or re-plugged.
  while kill -0 "$rig" 2>/dev/null && kill -0 "$bridge" 2>/dev/null \
        && [ "$(ident "$dev")" = "$id" ]; do sleep 2; done
  kill "$rig" 2>/dev/null; wait "$rig" 2>/dev/null
  echo "rigctld stopped"
  sleep 3
done
echo "bridge exited"; exit 1

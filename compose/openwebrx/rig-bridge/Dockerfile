# Hamlib rigctld + rig_bridge.py for the rig_sync plugin. Built by compose at deploy time.
FROM debian:trixie-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 libhamlib-utils tini \
 && rm -rf /var/lib/apt/lists/*

COPY rig_bridge.py entrypoint.sh /opt/rig-bridge/

ENTRYPOINT ["tini", "-g", "--", "sh", "/opt/rig-bridge/entrypoint.sh"]

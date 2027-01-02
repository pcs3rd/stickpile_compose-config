# OpenWebRX+ with radio sync

`rig-bridge` (built at deploy time) connects the [rig_sync](https://github.com/VE6DHE/openwebrx-plugins/tree/main/receiver/rig_sync)
plugin to Hamlib, so the page can follow the radio, or tune it in Two-way mode. It has no PTT command.

## Before the first deploy

Settings live in one external volume. On a node already running the old `./etc` and `./var` layout,
copy them across first. OpenWebRX is briefly stopped while they copy:

```sh
docker volume create openwebrx_var
docker stop owrxp
docker run --rm --entrypoint sh --volumes-from owrxp:ro -v openwebrx_var:/new slechev/openwebrxplus:latest \
  -c 'cp -a /var/lib/openwebrx/. /new/ && ls -l /new'
docker start owrxp
```

On a new node, only the first line is needed. Without the volume the deploy stops with
"external volume not found" and leaves any running container alone.

`/etc/openwebrx` is filled from the image at every start and is not saved. To change a file there, commit it and mount that one file.

## Radio

| Variable | Default | Use |
|---|---|---|
| `RIGCTLD` | empty | Remote rigctld as `IP:4532`. Empty = radio plugged into this node |
| `RIG_MODEL` | `2057` | Hamlib model (QMX/QMX+), local radio only |
| `RIG_DEVICE` | `/host-dev/serial/by-id/*QMX*` | Serial port, local radio only |
| `RIG_ALLOW_CLIENTS` | `100.64.0.0/10` | Networks that may use the bridge |
| `RIG_ALLOW_ORIGINS` | the node's tailnet names | Page addresses, when opened by name |

For a remote radio, run this on its computer, listening only on its Tailscale address:

```sh
rigctld -m 2057 -r /dev/ttyACM0 -T <its 100.x address> -t 4532
```

`rig-bridge/rig_bridge.py` is a modified copy of upstream; its header lists the changes.
`plugins/receiver/rig_sync` is unmodified (upstream commit ee6b6bd).

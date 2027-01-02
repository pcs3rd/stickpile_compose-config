# OpenWebRX+ with radio sync

`rig-bridge` (built at deploy time) connects the [rig_sync](https://github.com/VE6DHE/openwebrx-plugins/tree/main/receiver/rig_sync)
plugin to Hamlib, so the page can follow the radio, or tune it in Two-way mode. It has no PTT command.

## Access

Traefik and a Tailscale sidecar serve the page at `https://websdr.tail7ccfd.ts.net`. No ports are opened on the host.

1. In the Tailscale admin console, under DNS, turn on MagicDNS and HTTPS Certificates.
2. Log the stack in once, either way:
    - Add an auth key to `secrets.enc.env` as `TS_AUTHKEY` before deploying. A tagged key stops the login expiring.
    - Or deploy without one, and open the sign-in link from `docker logs` of the `tailscale` container.

| Variable | Default | Use |
|---|---|---|
| `TS_AUTHKEY` | empty | Auth key for the first login. Empty = sign in with the link in the logs |
| `TS_HOSTNAME` | `websdr` | Device name. Must be unused, or Tailscale adds `-1` and the address won't match |
| `TS_DOMAIN` | `tail7ccfd.ts.net` | Tailnet name |
| `RIG_ALLOW_CLIENTS` | whole tailnet | Who may tune the radio, comma-separated |

## Storage

Everything set in the web page is saved in the `openwebrx_var` volume, which is created on the first deploy.
`/etc/openwebrx` is filled from the image at every start and is not saved. To change a file there,
commit it and mount that one file read-only.

## Radio

| Variable | Default | Use |
|---|---|---|
| `RIGCTLD` | empty | Remote rigctld as `IP:4532`. Empty = use `RIG_MODEL` on this node |
| `RIG_MAX_FREQ` | `1300000000` | Highest frequency the page may set, in Hz |
| `RIG_MODEL` | `1` | Hamlib model on this node. `1` = dummy radio, `2057` = QMX/QMX+ |
| `RIG_DEVICE` | `/host-dev/serial/by-id/*QMX*` | Serial port, local radio only |

For a remote radio, run this on its computer, listening only on its Tailscale address:

```sh
rigctld -m 2057 -r /dev/ttyACM0 -T <its 100.x address> -t 4532
```

`rig-bridge/rig_bridge.py` is a modified copy of upstream; its header lists the changes.
`plugins/receiver/rig_mute` is our own: it mutes the page while the radio transmits.
`plugins/receiver/rig_sync` is unmodified (upstream commit ee6b6bd).

# cc-ports — public + VPN‑only ports on Clever Cloud

A tiny Node.js app that demonstrates **Clever Cloud Network Groups**: one HTTP
port is public, two others are reachable **only** over a private WireGuard VPN.

| Port   | Reachable from      | Response                            |
|--------|---------------------|-------------------------------------|
| `8080` | public internet     | `hello world`                       |
| `9457` | Network Group (VPN) | `you are on a VPN`                    |
| `4598` | Network Group (VPN) | `you are still on a VPN, buddy!` |

A Clever Cloud app exposes only **one** public port (`8080`), so `9457` and `4598`
are private by construction and reachable exclusively through the VPN.

📚 Deeper dives: **[NETWORK-GROUPS.md](./NETWORK-GROUPS.md)** (reference) and
**[TUTORIAL.md](./TUTORIAL.md)** (step‑by‑step).

---

## Run locally

```bash
# 8080 may be busy locally; override with PORT
PORT=8085 node server.js

curl localhost:8085   # hello world
curl localhost:9457   # you are on a VPN
curl localhost:4598   # you are still on a VPN, buddy!
```

---

## Deploy to Clever Cloud

Requires [Clever Tools](https://www.clever-cloud.com/developers/doc/cli/)
(`clever login`). Replace `<ORG>` with your `orga_…` id.

```bash
git add . && git commit -m "cc-ports"

clever create --type node "cc-ports" --org <ORG>   # create + link folder
clever deploy                                       # deploy
```

Clever prints your public URL. Verify:

```bash
curl -s https://<app>.cleverapps.io/          # -> hello world
# 9457 / 4598 are NOT exposed publicly (only 8080 is routed):
curl -s --max-time 8 http://<app>.cleverapps.io:9457/ || echo "unreachable (expected)"
```

---

## Test the VPN ports with a Network Group

```bash
# 1. Create the NG and link the app
APP=<app_id>                       # from `clever applications list` or .clever.json
clever ng create cc-ports-vpn --link "$APP" --org <ORG>

# 2. ⚠️ Restart the app — linking alone does NOT put a running instance on the mesh
clever restart

# 3. Get the app's current NG IP (changes on every restart!) into a variable.
#    `last` picks the most recently allocated peer (two may appear briefly
#    right after a restart/redeploy while the old instance is cleaned up).
APP_IP=$(clever ng get cc-ports-vpn --org <ORG> --format json \
  | jq -r '[.peers[] | select(.type=="CleverPeer") | .endpoint.ngTerm.host] | last')
echo "App NG IP: $APP_IP"

# 4. Register your laptop as an external peer
umask 077
wg genkey | tee wg-priv.key | wg pubkey > wg-pub.key
clever ng create external my-laptop cc-ports-vpn "$(cat wg-pub.key)" --org <ORG>

# 5. Build the WireGuard config (fill the private-key placeholder)
sed "s|<%PrivateKey%>|$(cat wg-priv.key)|" \
  <(clever ng get-config my-laptop cc-ports-vpn --org <ORG>) > wg-ccports.conf
chmod 600 wg-ccports.conf

# 6. Bring the tunnel up and hit the VPN-only ports (using $APP_IP from step 3)
sudo wg-quick up ./wg-ccports.conf
curl "http://$APP_IP:9457/"   # you are on a VPN
curl "http://$APP_IP:4598/"   # you are still on a VPN, buddy!
sudo wg-quick down ./wg-ccports.conf
```

### Gotchas

- **Restart after linking** — the WireGuard config loads at boot; a running
  instance won't join the mesh until it restarts/redeploys.
- **IPs are ephemeral** — every restart/redeploy/scale = a new peer IP. Don't
  hard‑code it; the stable handle is the member DNS name.
- **`*.cc-ng.cloud` names only resolve *inside* the NG** (apps/add-ons). External
  peers (laptop/phone) get no resolver — the `get-config` output has no `DNS =`
  line and the NG publishes no resolver IP — so address members by **IP** from a
  laptop (see step 3).
- **Never commit** `wg-*.key` or `*.conf` (already in `.gitignore`).

---

## Cleanup

```bash
sudo wg-quick down ./wg-ccports.conf
clever ng delete cc-ports-vpn --org <ORG>
clever delete
```

---

## Files

| File | Purpose |
|------|---------|
| `server.js` | The three HTTP servers |
| `package.json` | `npm start` entrypoint, Node engine |
| `.gitignore` | Keeps `node_modules`, keys and `.conf` out of git |
| `NETWORK-GROUPS.md` | Full reference on Network Groups |
| `TUTORIAL.md` | Guided walkthrough / blog post |
| `LICENSE` | GNU AGPL‑3.0‑or‑later |

---

## License

This project is licensed under the **GNU Affero General Public License v3.0 or
later (AGPL‑3.0‑or‑later)**. See [LICENSE](./LICENSE) for the full text.
